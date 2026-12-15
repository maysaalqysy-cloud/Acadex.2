import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bumpDailyStat,
  getOrCreateUserChat,
  getSessionSigningSecret,
  hashPassword,
  recordActivity,
  resetStore,
  saveStore,
  store,
  verifyUserPassword,
  type AiAgentRecord,
} from './server/store.ts';
import { approveAndExecuteSafe, createApprovalRequest, generateEnrollmentPdfBuffer } from './server/tools.ts';
import { runAcadexAgent, runAcadexAgentStream, summarizeSubjectNotes } from './server/agent.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

const SESSION_COOKIE_NAME = 'acadex_session';
const SESSION_SECRET = getSessionSigningSecret();
const ALLOWED_AGENT_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
]);

interface VerifiedSession {
  username: string;
  role: 'admin' | 'student';
  exp: number;
}

function toFiniteNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie || '';
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function signSessionToken(payload: VerifiedSession): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string | undefined): VerifiedSession | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as VerifiedSession;
    if (!parsed || !parsed.username || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    const account = store.users.get(parsed.username);
    if (!account || account.isActive === false || account.role !== parsed.role) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getAuthenticatedSession(req: Request): VerifiedSession | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) return verified;
  }
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'Max-Age=604800',
  ];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [`${SESSION_COOKIE_NAME}=`, 'HttpOnly', 'Path=/', 'Max-Age=0'];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host.split(',')[0].trim()) {
          res.status(403).json({ ok: false, error: 'طلب غير مصرح به (مصدر مختلف).' });
          return;
        }
      } catch {
        res.status(403).json({ ok: false, error: 'مصدر الطلب غير صالح.' });
        return;
      }
    }
  }
  const session = getAuthenticatedSession(req);
  if (!session) {
    res.status(401).json({ ok: false, error: 'انتهت جلسة الدخول. يرجى تسجيل الدخول مرة أخرى.' });
    return;
  }
  if (session.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'غير مصرح لك بالوصول إلى صلاحيات المسؤول.' });
    return;
  }
  res.locals.session = session;
  next();
}

function sanitizeUserForClient(account: {
  username: string;
  fullName: string;
  role: 'admin' | 'student';
  email: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}) {
  return {
    username: account.username,
    fullName: account.fullName,
    role: account.role,
    email: account.email,
    isActive: account.isActive,
    createdAt: account.createdAt,
    lastLoginAt: account.lastLoginAt,
  };
}

function buildAdminNotifications() {
  const notifications: Array<{
    id: string;
    title: string;
    message: string;
    severity: 'info' | 'warning' | 'error' | 'success';
    category: 'system' | 'academic' | 'user' | 'agent';
    createdAt: string;
    read: boolean;
    targetSection: string;
  }> = [];

  const readSet = new Set(store.readNotificationIds);
  const nowIso = new Date().toISOString();

  if (!(process.env.GEMINI_API_KEY || '').trim()) {
    const id = 'sys-missing-gemini-key';
    notifications.push({
      id,
      title: 'مفتاح الذكاء الاصطناعي غير مضبوط',
      message: 'متغير GEMINI_API_KEY غير متوفر حالياً، قد تتوقف ردود الوكلاء الذكيين حتى يتم ضبطه.',
      severity: 'error',
      category: 'system',
      createdAt: nowIso,
      read: readSet.has(id),
      targetSection: 'settings',
    });
  }

  const pendingApprovals = store.approvals.filter((a) => a.status === 'PENDING');
  if (pendingApprovals.length > 0) {
    const id = `pending-approvals-${pendingApprovals.length}-${pendingApprovals[0]?.approval_id ?? 0}`;
    notifications.push({
      id,
      title: `طلبات تسجيل بانتظار المراجعة (${pendingApprovals.length})`,
      message: `يوجد ${pendingApprovals.length} طلب تسجيل معلق يحتاج اعتماد أو رفض من الإدارة.`,
      severity: 'warning',
      category: 'academic',
      createdAt: pendingApprovals[0]?.created_at || nowIso,
      read: readSet.has(id),
      targetSection: 'academic',
    });
  }

  const lowSeatSections = store.sections.filter((s) => s.available_seats <= 3);
  for (const sec of lowSeatSections.slice(0, 3)) {
    const id = `low-seats-${sec.section_id}-${sec.available_seats}`;
    notifications.push({
      id,
      title: `قرب اكتمال المقاعد — ${sec.course_code}`,
      message: `الشعبة "${sec.section_name}" متبقٍ فيها ${sec.available_seats} مقاعد فقط من أصل ${sec.total_seats}.`,
      severity: 'warning',
      category: 'academic',
      createdAt: nowIso,
      read: readSet.has(id),
      targetSection: 'academic',
    });
  }

  const recentSystemErrors = store.activityLogs.filter((l) => l.severity === 'error').slice(0, 3);
  for (const errLog of recentSystemErrors) {
    const id = `log-${errLog.id}`;
    notifications.push({
      id,
      title: errLog.title,
      message: errLog.description,
      severity: 'error',
      category: 'system',
      createdAt: errLog.createdAt,
      read: readSet.has(id),
      targetSection: 'activity',
    });
  }

  const pausedAgents = store.agents.filter((a) => a.status === 'paused');
  if (pausedAgents.length > 0) {
    const id = `paused-agents-${pausedAgents.map((a) => a.id).join(',')}`;
    notifications.push({
      id,
      title: `وكلاء ذكيون متوقفون (${pausedAgents.length})`,
      message: `الوكلاء المتوقفون حالياً: ${pausedAgents.map((a) => a.name).join('، ')}.`,
      severity: 'info',
      category: 'agent',
      createdAt: nowIso,
      read: readSet.has(id),
      targetSection: 'agents',
    });
  }

  const recentUserLogs = store.activityLogs
    .filter((l) => l.type === 'user' && l.severity === 'success')
    .slice(0, 2);
  for (const uLog of recentUserLogs) {
    const id = `log-${uLog.id}`;
    notifications.push({
      id,
      title: uLog.title,
      message: uLog.description,
      severity: 'info',
      category: 'user',
      createdAt: uLog.createdAt,
      read: readSet.has(id),
      targetSection: 'users',
    });
  }

  return notifications;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body || {};
  const cleanId = String(identifier || '').trim();
  const cleanPass = String(password || '').trim();

  let matchedUser = null;
  for (const account of store.users.values()) {
    if (account.username === cleanId || account.email.toLowerCase() === cleanId.toLowerCase()) {
      matchedUser = account;
      break;
    }
  }

  if (!matchedUser || !verifyUserPassword(cleanPass, matchedUser)) {
    res.status(401).json({ ok: false, error: 'بيانات الدخول غير صحيحة.' });
    return;
  }

  if (matchedUser.isActive === false) {
    res.status(403).json({ ok: false, error: 'تم تعطيل هذا الحساب من قبل المسؤول.' });
    return;
  }

  matchedUser.lastLoginAt = new Date().toISOString();
  bumpDailyStat('logins');
  recordActivity(
    {
      type: 'user',
      title: 'تسجيل دخول إلى المنصة',
      description: `سجّل ${matchedUser.fullName || matchedUser.username} (${matchedUser.role === 'admin' ? 'مسؤول' : 'متدرب'}) دخوله.`,
      actor: matchedUser.username,
      severity: 'info',
    },
    false,
  );
  saveStore();

  const token = signSessionToken({
    username: matchedUser.username,
    role: matchedUser.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  setSessionCookie(req, res, token);

  res.json({
    ok: true,
    user: {
      username: matchedUser.username,
      role: matchedUser.role,
      email: matchedUser.email,
      fullName: matchedUser.fullName,
    },
  });
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session) {
    res.status(401).json({ ok: false, error: 'غير مسجل الدخول.' });
    return;
  }
  const account = store.users.get(session.username);
  if (!account) {
    res.status(401).json({ ok: false, error: 'الحساب غير موجود.' });
    return;
  }
  res.json({
    ok: true,
    user: {
      username: account.username,
      role: account.role,
      email: account.email,
      fullName: account.fullName,
    },
  });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();

  let matchedUser = null;
  for (const account of store.users.values()) {
    if (account.email.toLowerCase() === cleanEmail) {
      matchedUser = account;
      break;
    }
  }

  if (!matchedUser) {
    res.status(404).json({ ok: false, error: 'لم يتم العثور على حساب مرتبط بهذا البريد.' });
    return;
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.resetCodes.set(cleanEmail, { code, username: matchedUser.username });

  res.json({
    ok: true,
    previewCode: code,
    message: `لم يتم ضبط SMTP في البيئة؛ تم عرض كود التحقق للمعاينة. | كود التحقق: ${code}`,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, code, newPassword } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();
  const cleanNew = String(newPassword || '').trim();

  const saved = store.resetCodes.get(cleanEmail);
  if (!saved || saved.code !== cleanCode || cleanNew.length < 4) {
    res.status(400).json({ ok: false, error: 'الكود غير صحيح أو كلمة المرور قصيرة.' });
    return;
  }

  const account = store.users.get(saved.username);
  if (account) {
    account.passwordHash = hashPassword(cleanNew);
    delete account.password;
    recordActivity(
      {
        type: 'user',
        title: 'تحديث كلمة مرور حساب',
        description: `تمت إعادة تعيين كلمة المرور للحساب ${account.username}.`,
        actor: account.username,
        severity: 'info',
      },
      false,
    );
    saveStore();
  }
  store.resetCodes.delete(cleanEmail);
  res.json({ ok: true, message: 'تم تحديث كلمة المرور بنجاح.' });
});

// State route
app.get('/api/state', (req, res) => {
  const username = String(req.query.username || '').trim();
  const role = String(req.query.role || 'student') === 'admin' ? 'admin' : 'student';
  const gov = String(req.query.gov || 'عمّان');

  const joinedSections = store.sections
    .map((s) => {
      const c = store.courses.find((course) => course.code === s.course_code);
      if (!c) return null;
      return {
        section_id: s.section_id,
        course_code: c.code,
        course_title: c.title,
        track_name: c.track_name,
        duration_weeks: c.duration_weeks,
        level: c.level,
        fee_jod: c.fee_jod,
        certificate_type: c.certificate_type,
        section_name: s.section_name,
        instructor: s.instructor || 'مجهول',
        training_mode: s.training_mode || 'حضوري',
        days_time: s.days_time,
        room: s.room,
        available_seats: s.available_seats,
        total_seats: s.total_seats,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.course_code.localeCompare(b.course_code) || a.section_id - b.section_id);

  const chatMessages = username ? getOrCreateUserChat(username, role, gov) : [];
  const savedCourses = username ? store.savedCourses[username] || [] : [];
  const availableAgents = store.agents
    .filter((a) => a.status === 'active')
    .map((a) => ({
      id: a.id,
      name: a.name,
      roleTitle: a.roleTitle,
      description: a.description,
      status: a.status,
      isDefault: Boolean(a.isDefault),
    }));

  res.json({
    courses: store.courses,
    sections: joinedSections,
    students: store.students,
    approvals: store.approvals,
    enrollments: store.enrollments,
    savedCourses,
    settings: store.settings,
    chatMessages,
    agents: availableAgents,
  });
});

// Chat routes
app.post('/api/chat', async (req, res) => {
  const { username, role, gov, studyMode, prefsText, message, agentId } = req.body || {};
  const cleanUser = String(username || '').trim();
  const cleanMsg = String(message || '').trim();
  const userRole = role === 'admin' ? 'admin' : 'student';
  const branch = String(gov || 'عمّان');
  const requestedAgentId = typeof agentId === 'string' && agentId.trim() ? agentId.trim() : undefined;

  if (!cleanUser || !cleanMsg) {
    res.status(400).json({ ok: false, error: 'الرسالة أو المستخدم غير صالح.' });
    return;
  }

  const history = getOrCreateUserChat(cleanUser, userRole, branch);
  const isNewConversation = !history.some((m) => m.role === 'user');
  const historyClean = history.map((m) => ({ role: m.role, content: m.content }));
  const nowIso = new Date().toISOString();

  history.push({ role: 'user', content: cleanMsg, logs: [], createdAt: nowIso });
  bumpDailyStat('messages');
  if (isNewConversation) {
    bumpDailyStat('conversations');
    const targetAgent =
      store.agents.find((a) => a.id === requestedAgentId) ||
      store.agents.find((a) => a.isDefault && a.status === 'active') ||
      store.agents[0];
    if (targetAgent) {
      targetAgent.conversationsCount += 1;
    }
  }

  const roleTag = userRole === 'admin' ? 'المسؤول' : 'المتدرب';
  const contextPrefix =
    `[المتحدث: ${roleTag} (${cleanUser}) | الأكاديمية: ${store.settings.academy_name} | ` +
    `الفرع: ${branch} | الفترة: ${studyMode || 'مسائي'} | خيارات: ${prefsText || 'لا يوجد'} | السياسة: ${store.settings.academy_policy}]\n`;

  const agentResult = await runAcadexAgent(contextPrefix + cleanMsg, historyClean, requestedAgentId, cleanUser);

  history.push({
    role: 'assistant',
    content: agentResult.reply,
    logs: agentResult.tool_logs,
    sources: agentResult.sources,
    searchQueries: agentResult.searchQueries,
    agentId: agentResult.agentId,
    agentName: agentResult.agentName,
    createdAt: new Date().toISOString(),
  });
  if (isNewConversation) {
    recordActivity(
      {
        type: 'chat',
        title: 'محادثة جديدة مع الوكيل الذكي',
        description: `بدأ ${cleanUser} محادثة جديدة مع ${agentResult.agentName || 'Acadex'}.`,
        actor: cleanUser,
        severity: 'info',
      },
      false,
    );
  }
  saveStore();

  res.json({
    ok: !agentResult.error,
    reply: agentResult.reply,
    logs: agentResult.tool_logs,
    sources: agentResult.sources,
    searchQueries: agentResult.searchQueries,
    chatMessages: history,
  });
});

app.post('/api/chat/stream', async (req, res) => {
  const { username, role, gov, studyMode, prefsText, message, agentId } = req.body || {};
  const cleanUser = String(username || '').trim();
  const cleanMsg = String(message || '').trim();
  const userRole = role === 'admin' ? 'admin' : 'student';
  const branch = String(gov || 'عمّان');
  const requestedAgentId = typeof agentId === 'string' && agentId.trim() ? agentId.trim() : undefined;

  if (!cleanUser || !cleanMsg) {
    res.status(400).json({ ok: false, error: 'الرسالة أو المستخدم غير صالح.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  req.socket?.setNoDelay?.(true);
  res.socket?.setNoDelay?.(true);
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const safeWriteSse = (payload: Record<string, unknown>) => {
    if (clientClosed || res.writableEnded || res.destroyed) return;
    try {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch {
      clientClosed = true;
    }
  };

  const history = getOrCreateUserChat(cleanUser, userRole, branch);
  const isNewConversation = !history.some((m) => m.role === 'user');
  const historyClean = history.map((m) => ({ role: m.role, content: m.content }));
  history.push({ role: 'user', content: cleanMsg, logs: [], createdAt: new Date().toISOString() });
  bumpDailyStat('messages');
  if (isNewConversation) {
    bumpDailyStat('conversations');
    const targetAgent =
      store.agents.find((a) => a.id === requestedAgentId) ||
      store.agents.find((a) => a.isDefault && a.status === 'active') ||
      store.agents[0];
    if (targetAgent) {
      targetAgent.conversationsCount += 1;
    }
  }

  const roleTag = userRole === 'admin' ? 'إدارة' : 'متدرب';
  const contextPrefix = `[${roleTag}:${cleanUser}|${branch}|${studyMode || 'مسائي'}|${prefsText || 'عادي'}]\n`;

  const agentResult = await runAcadexAgentStream(
    contextPrefix + cleanMsg,
    historyClean,
    (delta) => {
      safeWriteSse({ type: 'delta', text: delta });
    },
    requestedAgentId,
    cleanUser,
  );

  history.push({
    role: 'assistant',
    content: agentResult.reply,
    logs: agentResult.tool_logs,
    sources: agentResult.sources,
    searchQueries: agentResult.searchQueries,
    agentId: agentResult.agentId,
    agentName: agentResult.agentName,
    createdAt: new Date().toISOString(),
  });
  if (isNewConversation) {
    recordActivity(
      {
        type: 'chat',
        title: 'محادثة جديدة مع الوكيل الذكي',
        description: `بدأ ${cleanUser} محادثة جديدة مع ${agentResult.agentName || 'Acadex'}.`,
        actor: cleanUser,
        severity: 'info',
      },
      false,
    );
  }
  saveStore();

  safeWriteSse({
    type: 'done',
    ok: !agentResult.error,
    chatMessages: history,
    toolUsed: agentResult.tool_logs.some((l) => 'tool' in l),
  });
  if (!res.writableEnded) {
    res.end();
  }
});

app.post('/api/chat/clear', (req, res) => {
  const { username, role, gov } = req.body || {};
  const cleanUser = String(username || '').trim();
  const userRole = role === 'admin' ? 'admin' : 'student';
  const branch = String(gov || 'عمّان');
  if (!cleanUser) {
    res.status(400).json({ ok: false });
    return;
  }
  store.chatHistories.delete(cleanUser);
  const chatMessages = getOrCreateUserChat(cleanUser, userRole, branch);
  saveStore();
  res.json({ ok: true, chatMessages });
});

// Subject Summarizer route
app.post('/api/summarize', async (req, res) => {
  const { subjectTitle, notes } = req.body || {};
  const cleanNotes = String(notes || '').trim();
  if (!cleanNotes) {
    res.status(400).json({ ok: false, error: 'أدخل نص المادة أو الملاحظات المراد تلخيصها.' });
    return;
  }
  const result = await summarizeSubjectNotes(String(subjectTitle || '').trim(), cleanNotes);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

// Admin Course & Section Creation
app.post('/api/courses', requireAdmin, (req, res) => {
  const {
    code,
    title,
    track_name,
    duration_weeks,
    level,
    fee_jod,
    instructor,
    training_mode,
    section_name,
    days_time,
    room,
    total_seats,
  } = req.body || {};

  const cleanCode = String(code || '').trim().toUpperCase();
  const cleanTitle = String(title || '').trim();
  if (!cleanCode || !cleanTitle) {
    res.status(400).json({ ok: false, error: 'أدخل رمز الدورة واسمها.' });
    return;
  }

  const safeFee = Math.max(0, toFiniteNum(fee_jod, 75));
  const safeWeeks = Math.max(1, Math.round(toFiniteNum(duration_weeks, 6)));
  const existingCourse = store.courses.find((c) => c.code === cleanCode);
  if (existingCourse) {
    existingCourse.title = cleanTitle;
    existingCourse.level = String(level || 'مبتدئ');
    existingCourse.fee_jod = safeFee;
    existingCourse.duration_weeks = safeWeeks;
    existingCourse.track_name = String(track_name || 'قواعد البيانات والبيانات');
    existingCourse.certificate_type = 'شهادة إتمام معتمدة';
  } else {
    store.courses.push({
      course_id: store.nextIds.course++,
      code: cleanCode,
      title: cleanTitle,
      level: String(level || 'مبتدئ'),
      fee_jod: safeFee,
      duration_weeks: safeWeeks,
      track_name: String(track_name || 'قواعد البيانات والبيانات'),
      certificate_type: 'شهادة إتمام معتمدة',
    });
  }

  const seats = Math.max(1, Math.round(toFiniteNum(total_seats, 30)));
  store.sections.push({
    section_id: store.nextIds.section++,
    course_code: cleanCode,
    section_name: String(section_name || 'شعبة مسائية A').trim(),
    days_time: String(days_time || 'أحد وثلاثاء | 18:00 - 20:00').trim(),
    room: String(room || 'مختبر التدريب 1').trim(),
    total_seats: seats,
    available_seats: seats,
    instructor: String(instructor || 'مجهول').trim() || 'مجهول',
    training_mode: String(training_mode || 'حضوري'),
  });
  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'academic',
      title: `إضافة دورة/شعبة (${cleanCode})`,
      description: `تمت إضافة الشعبة "${String(section_name || 'شعبة مسائية A').trim()}" للدورة ${cleanTitle}.`,
      actor,
      severity: 'success',
    },
    false,
  );
  saveStore();

  res.json({ ok: true, message: 'تمت إضافة الدورة والشعبة بنجاح.' });
});

// Save / Unsave course per user (persisted until deleted by user)
app.post('/api/saved-courses', (req, res) => {
  const { username, course_code } = req.body || {};
  const cleanUser = String(username || '').trim();
  const cleanCode = String(course_code || '').trim().toUpperCase();
  if (!cleanUser || !cleanCode) {
    res.status(400).json({ ok: false, error: 'بيانات غير مكتملة.' });
    return;
  }
  const existing = store.savedCourses[cleanUser] || [];
  if (!existing.includes(cleanCode)) {
    store.savedCourses[cleanUser] = [cleanCode, ...existing];
    saveStore();
  }
  res.json({ ok: true, savedCourses: store.savedCourses[cleanUser] });
});

app.delete('/api/saved-courses/:code', (req, res) => {
  const cleanCode = String(req.params.code || '').trim().toUpperCase();
  const cleanUser = String(req.query.username || req.body?.username || '').trim();
  if (!cleanUser || !cleanCode) {
    res.status(400).json({ ok: false, error: 'بيانات غير مكتملة.' });
    return;
  }
  const existing = store.savedCourses[cleanUser] || [];
  store.savedCourses[cleanUser] = existing.filter((c) => c !== cleanCode);
  saveStore();
  res.json({ ok: true, savedCourses: store.savedCourses[cleanUser] });
});

// Admin Delete Course (and its sections)
app.delete('/api/courses/:code', requireAdmin, (req, res) => {
  const cleanCode = String(req.params.code || '').trim().toUpperCase();
  const courseIdx = store.courses.findIndex((c) => c.code === cleanCode);
  if (courseIdx === -1) {
    res.status(404).json({ ok: false, error: 'الدورة غير موجودة.' });
    return;
  }

  const removedSectionIds = new Set(
    store.sections.filter((s) => s.course_code === cleanCode).map((s) => s.section_id),
  );
  store.courses.splice(courseIdx, 1);
  store.sections = store.sections.filter((s) => s.course_code !== cleanCode);
  store.approvals = store.approvals.filter((a) => !removedSectionIds.has(a.section_id));
  store.enrollments = store.enrollments.filter((e) => !removedSectionIds.has(e.section_id));
  for (const stu of store.students) {
    if (stu.enrolled_section_id !== null && removedSectionIds.has(stu.enrolled_section_id)) {
      stu.enrolled_section_id = null;
    }
  }
  for (const uname of Object.keys(store.savedCourses)) {
    store.savedCourses[uname] = (store.savedCourses[uname] || []).filter((c) => c !== cleanCode);
  }

  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'academic',
      title: `حذف الدورة ${cleanCode}`,
      description: `تم حذف الدورة ${cleanCode} وكافة شعبها المرتبطة.`,
      actor,
      severity: 'warning',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, message: `تم حذف الدورة ${cleanCode} بنجاح.` });
});

// Admin Delete Section (removes parent course too if no sections remain)
app.delete('/api/sections/:sectionId', requireAdmin, (req, res) => {
  const secId = Number(req.params.sectionId);
  if (!Number.isFinite(secId)) {
    res.status(400).json({ ok: false, error: 'معرّف الشعبة غير صالح.' });
    return;
  }
  const sec = store.sections.find((s) => s.section_id === secId);
  if (!sec) {
    res.status(404).json({ ok: false, error: 'الشعبة غير موجودة.' });
    return;
  }

  store.sections = store.sections.filter((s) => s.section_id !== secId);
  store.approvals = store.approvals.filter((a) => a.section_id !== secId);
  store.enrollments = store.enrollments.filter((e) => e.section_id !== secId);
  for (const stu of store.students) {
    if (stu.enrolled_section_id === secId) {
      stu.enrolled_section_id = null;
    }
  }

  const remainingForCourse = store.sections.some((s) => s.course_code === sec.course_code);
  if (!remainingForCourse) {
    store.courses = store.courses.filter((c) => c.code !== sec.course_code);
    for (const uname of Object.keys(store.savedCourses)) {
      store.savedCourses[uname] = (store.savedCourses[uname] || []).filter((c) => c !== sec.course_code);
    }
  }

  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'academic',
      title: `حذف الشعبة #${secId}`,
      description: `تم حذف الشعبة ${sec.section_name} (${sec.course_code}).`,
      actor,
      severity: 'warning',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, message: `تم حذف الشعبة #${secId} بنجاح.` });
});

// Admin Student Update
app.put('/api/students/:code', requireAdmin, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const student = store.students.find((s) => s.student_code === code);
  if (!student) {
    res.status(404).json({ ok: false, error: 'المتدرب غير موجود.' });
    return;
  }

  const { student_category, track_or_major, course_goal, payment_status, attendance_rate } = req.body || {};
  if (student_category !== undefined) student.student_category = String(student_category);
  if (track_or_major !== undefined) student.track_or_major = String(track_or_major);
  if (course_goal !== undefined) student.course_goal = String(course_goal);
  if (payment_status !== undefined) student.payment_status = String(payment_status);
  if (attendance_rate !== undefined) {
    const parsedRate = Number(attendance_rate);
    if (Number.isFinite(parsedRate)) {
      student.attendance_rate = Math.min(100, Math.max(0, parsedRate));
    }
  }
  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'academic',
      title: `تحديث سجل المتدرب ${code}`,
      description: `تم تحديث البيانات الأكاديمية للمتدرب ${student.display_label}.`,
      actor,
      severity: 'info',
    },
    false,
  );
  saveStore();

  res.json({ ok: true, message: 'تم تحديث بيانات المتدرب.' });
});

// Student Direct Approval Request & Admin Approvals
app.post('/api/approvals', (req, res) => {
  const { student_code, section_id, note, submitted_by } = req.body || {};
  const cleanCode = String(student_code || '').trim().toUpperCase();
  const secId = Number(section_id);
  const session = getAuthenticatedSession(req);
  const submittedBy = session?.username || String(submitted_by || '').trim() || cleanCode;

  if (!cleanCode || !Number.isFinite(secId)) {
    res.status(400).json({ ok: false, error: 'حدد كود المتدرب والشعبة المطلوبة.' });
    return;
  }

  const sec = store.sections.find((s) => s.section_id === secId);
  const course = sec ? store.courses.find((c) => c.code === sec.course_code) : undefined;
  if (!sec || !course) {
    res.status(404).json({ ok: false, error: 'الشعبة المطلوبة غير موجودة.' });
    return;
  }
  if (sec.available_seats <= 0) {
    res.status(400).json({ ok: false, error: 'لا توجد مقاعد شاغرة متبقية في هذه الشعبة.' });
    return;
  }

  const alreadyEnrolled = store.enrollments.some(
    (e) => e.student_code === cleanCode && e.section_id === secId,
  );
  if (alreadyEnrolled) {
    res.status(400).json({
      ok: false,
      error: `المتدرب ${cleanCode} مسجل ومعتمد بالفعل في الشعبة #${secId}.`,
    });
    return;
  }

  const duplicatePending = store.approvals.find(
    (a) => a.student_code === cleanCode && a.section_id === secId && a.status === 'PENDING',
  );
  if (duplicatePending) {
    saveStore();
    res.status(400).json({
      ok: false,
      error: `يوجد طلب معلق محفوظ بالفعل (#${duplicatePending.approval_id}) لهذا المتدرب في نفس الشعبة.`,
    });
    return;
  }

  const cleanNote = String(note || '').trim();
  const summary = `طلب تسجيل ${cleanCode} في ${course.code} - ${course.title} (${sec.section_name})${cleanNote ? ` | ملاحظة: ${cleanNote}` : ''}`;
  const created = createApprovalRequest('ENROLLMENT', cleanCode, secId, course.fee_jod, summary, {
    submittedBy,
    note: cleanNote,
  });
  res.json({
    ok: true,
    approval_id: created.approval_id,
    approval: created.approval,
    message: `تم حفظ وإرسال طلب التسجيل #${created.approval_id} إلى الإدارة بنجاح.`,
  });
});

// Admin Approvals & Receipts
app.post('/api/approvals/:id/approve', requireAdmin, (req, res) => {
  const approvalId = Number(req.params.id);
  if (!Number.isFinite(approvalId)) {
    res.status(400).json({ ok: false, error: 'رقم الطلب غير صالح.' });
    return;
  }
  const result = approveAndExecuteSafe(approvalId);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/approvals/:id/reject', requireAdmin, (req, res) => {
  const approvalId = Number(req.params.id);
  if (!Number.isFinite(approvalId)) {
    res.status(400).json({ ok: false, error: 'رقم الطلب غير صالح.' });
    return;
  }
  const appr = store.approvals.find((a) => a.approval_id === approvalId);
  if (!appr) {
    res.status(404).json({ ok: false, error: 'طلب الموافقة غير موجود.' });
    return;
  }
  appr.status = 'REJECTED';
  appr.updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'academic',
      title: `رفض طلب التسجيل #${approvalId}`,
      description: `تم رفض طلب المتدرب ${appr.student_code}.`,
      actor,
      severity: 'warning',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, message: 'تم رفض الطلب وحفظ القرار.' });
});

app.delete('/api/approvals/:id', (req, res) => {
  const approvalId = Number(req.params.id);
  if (!Number.isFinite(approvalId)) {
    res.status(400).json({ ok: false, error: 'رقم الطلب غير صالح.' });
    return;
  }
  const idx = store.approvals.findIndex((a) => a.approval_id === approvalId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: 'الطلب غير موجود.' });
    return;
  }
  store.approvals.splice(idx, 1);
  saveStore();
  res.json({ ok: true, message: `تم حذف الطلب #${approvalId}.` });
});

app.delete('/api/enrollments/:id', (req, res) => {
  const enrollmentId = Number(req.params.id);
  if (!Number.isFinite(enrollmentId)) {
    res.status(400).json({ ok: false, error: 'رقم التسجيل غير صالح.' });
    return;
  }
  const idx = store.enrollments.findIndex((e) => e.enrollment_id === enrollmentId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: 'التسجيل غير موجود.' });
    return;
  }
  const [removed] = store.enrollments.splice(idx, 1);
  const sec = store.sections.find((s) => s.section_id === removed.section_id);
  if (sec && sec.available_seats < sec.total_seats) {
    sec.available_seats += 1;
  }
  const stu = store.students.find((s) => s.student_code === removed.student_code);
  if (stu && stu.enrolled_section_id === removed.section_id) {
    const nextEnr = store.enrollments.find((e) => e.student_code === removed.student_code);
    stu.enrolled_section_id = nextEnr ? nextEnr.section_id : null;
  }
  saveStore();
  res.json({ ok: true, message: `تم حذف التسجيل #${enrollmentId} بنجاح.` });
});

app.put('/api/enrollments/:id', requireAdmin, (req, res) => {
  const enrollmentId = Number(req.params.id);
  if (!Number.isFinite(enrollmentId)) {
    res.status(400).json({ ok: false, error: 'رقم التسجيل غير صالح.' });
    return;
  }
  const enrollment = store.enrollments.find((e) => e.enrollment_id === enrollmentId);
  if (!enrollment) {
    res.status(404).json({ ok: false, error: 'التسجيل غير موجود.' });
    return;
  }

  const {
    student_code,
    section_id,
    fee_jod,
    created_at,
    receipt_label,
    receipt_title,
    receipt_status,
    receipt_note,
    receipt_content,
  } = req.body || {};

  if (section_id !== undefined) {
    const newSecId = Number(section_id);
    if (!Number.isFinite(newSecId)) {
      res.status(400).json({ ok: false, error: 'رقم الشعبة غير صالح.' });
      return;
    }
    if (newSecId !== enrollment.section_id) {
      const newSec = store.sections.find((s) => s.section_id === newSecId);
      if (!newSec) {
        res.status(404).json({ ok: false, error: 'الشعبة المختارة غير موجودة.' });
        return;
      }
      if (newSec.available_seats <= 0) {
        res.status(400).json({ ok: false, error: 'لا توجد مقاعد شاغرة متبقية في الشعبة المختارة.' });
        return;
      }
      const oldSec = store.sections.find((s) => s.section_id === enrollment.section_id);
      if (oldSec && oldSec.available_seats < oldSec.total_seats) {
        oldSec.available_seats += 1;
      }
      newSec.available_seats -= 1;

      const oldStu = store.students.find((s) => s.student_code === enrollment.student_code);
      if (oldStu && oldStu.enrolled_section_id === enrollment.section_id) {
        oldStu.enrolled_section_id = newSecId;
      }
      enrollment.section_id = newSecId;
    }
  }

  if (student_code !== undefined) {
    const cleanCode = String(student_code).trim().toUpperCase();
    if (!cleanCode) {
      res.status(400).json({ ok: false, error: 'كود المتدرب لا يمكن أن يكون فارغاً.' });
      return;
    }
    enrollment.student_code = cleanCode;
  }

  if (fee_jod !== undefined) {
    const parsedFee = Number(fee_jod);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      res.status(400).json({ ok: false, error: 'قيمة الرسوم غير صالحة.' });
      return;
    }
    enrollment.fee_jod = parsedFee;
  }

  if (created_at !== undefined) {
    const cleanDate = String(created_at).trim();
    if (cleanDate) {
      enrollment.created_at = cleanDate;
    }
  }

  if (receipt_label !== undefined) {
    enrollment.receipt_label = String(receipt_label).trim() || undefined;
  }
  if (receipt_title !== undefined) {
    enrollment.receipt_title = String(receipt_title).trim() || undefined;
  }
  if (receipt_status !== undefined) {
    enrollment.receipt_status = String(receipt_status).trim() || undefined;
  }
  if (receipt_note !== undefined) {
    enrollment.receipt_note = String(receipt_note).trim() || undefined;
  }
  if (receipt_content !== undefined) {
    enrollment.receipt_content = String(receipt_content).trim() ? String(receipt_content) : undefined;
  }

  saveStore();
  res.json({ ok: true, enrollment, message: `تم تحديث الإيصال والتسجيل #${enrollmentId} بنجاح.` });
});

app.get('/api/receipts/:enrollmentId/pdf', async (req, res) => {
  const enrollmentId = Number(req.params.enrollmentId);
  if (!Number.isFinite(enrollmentId)) {
    res.status(400).json({ error: 'رقم التسجيل غير صالح.' });
    return;
  }
  const enrollment = store.enrollments.find((e) => e.enrollment_id === enrollmentId);
  if (!enrollment) {
    res.status(404).json({ error: 'الإيصال غير موجود.' });
    return;
  }
  try {
    const pdfBuf = await generateEnrollmentPdfBuffer(enrollmentId);
    if (!pdfBuf) {
      res.status(404).json({ error: 'تعذر توليد الإيصال.' });
      return;
    }
    const filename = `acadex_receipt_approval_${enrollment.approval_id}_${enrollment.student_code}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuf);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'PDF generation failed' });
  }
});

// Admin Settings & Reset
app.put('/api/settings', requireAdmin, (req, res) => {
  const { academy_name, academy_policy, menu_labels } = req.body || {};
  if (typeof academy_name === 'string' && academy_name.trim()) {
    store.settings.academy_name = academy_name.trim();
  }
  if (typeof academy_policy === 'string') {
    store.settings.academy_policy = academy_policy;
  }
  if (menu_labels && typeof menu_labels === 'object') {
    store.settings.menu_labels = {
      ...store.settings.menu_labels,
      ...menu_labels,
    };
  }
  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'settings',
      title: 'تعديل إعدادات المنصة',
      description: `تم تحديث إعدادات الأكاديمية (${store.settings.academy_name}).`,
      actor,
      severity: 'info',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, settings: store.settings });
});

app.post('/api/admin/reset-db', requireAdmin, (_req, res) => {
  const actor = res.locals.session?.username || 'admin';
  resetStore(actor);
  res.json({ ok: true, message: 'تم إعادة بناء قاعدة البيانات وإضافة المواد الثمانية.' });
});

// ==================== Admin Dashboard & Management API ====================

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const usersList = Array.from(store.users.values())
    .map(sanitizeUserForClient)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const conversations: Array<{
    username: string;
    fullName: string;
    email: string;
    role: 'admin' | 'student';
    messagesCount: number;
    userMessagesCount: number;
    agentName: string;
    lastMessageAt: string | null;
    messages: Array<{
      role: 'user' | 'assistant';
      content: string;
      agentName?: string;
      createdAt?: string;
      logsCount: number;
    }>;
  }> = [];

  for (const [uname, msgs] of store.chatHistories.entries()) {
    const userMsgCount = msgs.filter((m) => m.role === 'user').length;
    if (userMsgCount === 0 && msgs.length <= 1) continue;
    const acc = store.users.get(uname);
    const lastWithAgent = [...msgs].reverse().find((m) => m.agentName);
    const lastWithTime = [...msgs].reverse().find((m) => m.createdAt);
    conversations.push({
      username: uname,
      fullName: acc?.fullName || uname,
      email: acc?.email || `${uname}@acadex.local`,
      role: acc?.role || 'student',
      messagesCount: msgs.length,
      userMessagesCount: userMsgCount,
      agentName: lastWithAgent?.agentName || store.agents[0]?.name || 'Acadex',
      lastMessageAt: lastWithTime?.createdAt || null,
      messages: msgs.map((m) => ({
        role: m.role,
        content: m.content,
        agentName: m.agentName,
        createdAt: m.createdAt,
        logsCount: Array.isArray(m.logs) ? m.logs.length : 0,
      })),
    });
  }

  // Last 7 days strictly derived from real dailyStats (0 where no activity recorded)
  const dayFormatter = new Intl.DateTimeFormat('ar-JO', { weekday: 'short' });
  const weeklyActivity: Array<{
    date: string;
    label: string;
    logins: number;
    conversations: number;
    messages: number;
    actions: number;
  }> = [];

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().slice(0, 10);
    const bucket = store.dailyStats[dateKey] || { logins: 0, conversations: 0, messages: 0, actions: 0 };
    weeklyActivity.push({
      date: dateKey,
      label: dayFormatter.format(d),
      logins: bucket.logins,
      conversations: bucket.conversations,
      messages: bucket.messages,
      actions: bucket.actions,
    });
  }

  const totalAgentMessages = store.agents.reduce((sum, a) => sum + Number(a.messagesCount || 0), 0);
  const agentUsage = store.agents.map((a) => ({
    id: a.id,
    name: a.name,
    roleTitle: a.roleTitle,
    status: a.status,
    conversationsCount: a.conversationsCount,
    messagesCount: a.messagesCount,
    sharePct: totalAgentMessages > 0 ? Math.round((a.messagesCount / totalAgentMessages) * 100) : 0,
  }));

  const cumulativeConversations = Object.values(store.dailyStats).reduce(
    (sum, b) => sum + Number(b.conversations || 0),
    0,
  );
  const totalConversations = Math.max(conversations.length, cumulativeConversations);
  const totalMessages = Object.values(store.dailyStats).reduce((sum, b) => sum + Number(b.messages || 0), 0);

  const apiKeyConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const recentErrorsCount = store.activityLogs.filter((l) => l.severity === 'error').length;
  const systemHealthStatus: 'healthy' | 'warning' | 'degraded' = !apiKeyConfigured
    ? 'warning'
    : recentErrorsCount > 0
    ? 'degraded'
    : 'healthy';

  const notifications = buildAdminNotifications();

  res.json({
    ok: true,
    generatedAt: new Date().toISOString(),
    stats: {
      totalUsers: usersList.length,
      activeUsers: usersList.filter((u) => u.isActive).length,
      totalAgents: store.agents.length,
      activeAgents: store.agents.filter((a) => a.status === 'active').length,
      totalConversations,
      activeConversations: conversations.length,
      totalMessages,
      pendingApprovals: store.approvals.filter((a) => a.status === 'PENDING').length,
      totalCourses: store.courses.length,
      totalEnrollments: store.enrollments.length,
    },
    systemHealth: {
      status: systemHealthStatus,
      label:
        systemHealthStatus === 'healthy'
          ? 'مستقر ويعمل بكفاءة'
          : systemHealthStatus === 'warning'
          ? 'بحاجة لمفتاح AI'
          : 'رُصدت أخطاء حديثة',
      apiKeyConfigured,
      uptimeSeconds: Math.round(process.uptime()),
      storageStatus: 'متصل ومستمر (.data)',
      recentErrorsCount,
    },
    weeklyActivity,
    agentUsage,
    users: usersList,
    agents: store.agents,
    conversations,
    notifications,
    activityLogs: store.activityLogs.slice(0, 120),
    approvals: store.approvals,
    enrollments: store.enrollments,
  });
});

app.post('/api/admin/users', requireAdmin, (req, res) => {
  const { username, fullName, email, password, role, isActive } = req.body || {};
  const cleanUsername = String(username || '').trim();
  const cleanFullName = String(fullName || '').trim() || cleanUsername;
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '').trim();
  const userRole: 'admin' | 'student' = role === 'admin' ? 'admin' : 'student';

  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(cleanUsername)) {
    res.status(400).json({ ok: false, error: 'اسم المستخدم يجب أن يكون 3-32 حرفاً إنجليزياً أو أرقاماً بدون مسافات.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ ok: false, error: 'يرجى إدخال بريد إلكتروني صحيح.' });
    return;
  }
  if (cleanPassword.length < 4) {
    res.status(400).json({ ok: false, error: 'كلمة المرور يجب أن تكون 4 أحرف على الأقل.' });
    return;
  }
  if (store.users.has(cleanUsername)) {
    res.status(409).json({ ok: false, error: 'اسم المستخدم مسجل مسبقاً.' });
    return;
  }
  for (const existing of store.users.values()) {
    if (existing.email.toLowerCase() === cleanEmail) {
      res.status(409).json({ ok: false, error: 'البريد الإلكتروني مستخدم لحساب آخر.' });
      return;
    }
  }

  const created = {
    username: cleanUsername,
    passwordHash: hashPassword(cleanPassword),
    fullName: cleanFullName,
    role: userRole,
    email: cleanEmail,
    isActive: isActive !== false,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };
  store.users.set(cleanUsername, created);

  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'user',
      title: `تسجيل مستخدم جديد (${cleanUsername})`,
      description: `أضاف المسؤول حساب ${cleanFullName} بصلاحية ${userRole === 'admin' ? 'مسؤول' : 'متدرب'}.`,
      actor,
      severity: 'success',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, user: sanitizeUserForClient(created), message: `تم إنشاء المستخدم ${cleanUsername} بنجاح.` });
});

app.put('/api/admin/users/:username', requireAdmin, (req, res) => {
  const targetUsername = String(req.params.username || '').trim();
  const account = store.users.get(targetUsername);
  if (!account) {
    res.status(404).json({ ok: false, error: 'المستخدم غير موجود.' });
    return;
  }

  const actorSession = res.locals.session as VerifiedSession;
  const { fullName, email, role, isActive, password } = req.body || {};

  const nextRole: 'admin' | 'student' = role === undefined ? account.role : role === 'admin' ? 'admin' : 'student';
  const nextActive = isActive === undefined ? account.isActive : Boolean(isActive);

  if (actorSession.username === targetUsername && (!nextActive || nextRole !== 'admin')) {
    res.status(400).json({ ok: false, error: 'لا يمكنك تعطيل حسابك الحالي أو سحب صلاحية الإدارة من نفسك.' });
    return;
  }

  const otherActiveAdmins = Array.from(store.users.values()).filter(
    (u) => u.username !== targetUsername && u.role === 'admin' && u.isActive !== false,
  );
  if (account.role === 'admin' && (nextRole !== 'admin' || !nextActive) && otherActiveAdmins.length === 0) {
    res.status(400).json({ ok: false, error: 'يجب الإبقاء على حساب مسؤول نشط واحد على الأقل.' });
    return;
  }

  if (email !== undefined) {
    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ ok: false, error: 'صيغة البريد الإلكتروني غير صحيحة.' });
      return;
    }
    for (const u of store.users.values()) {
      if (u.username !== targetUsername && u.email.toLowerCase() === cleanEmail) {
        res.status(409).json({ ok: false, error: 'البريد الإلكتروني مرتبط بحساب آخر.' });
        return;
      }
    }
    account.email = cleanEmail;
  }

  if (typeof fullName === 'string' && fullName.trim()) {
    account.fullName = fullName.trim();
  }
  account.role = nextRole;
  account.isActive = nextActive;

  if (typeof password === 'string' && password.trim()) {
    if (password.trim().length < 4) {
      res.status(400).json({ ok: false, error: 'كلمة المرور يجب أن تكون 4 أحرف على الأقل.' });
      return;
    }
    account.passwordHash = hashPassword(password.trim());
    delete account.password;
  }

  recordActivity(
    {
      type: 'user',
      title: `تحديث بيانات المستخدم ${targetUsername}`,
      description: `الحالة: ${account.isActive ? 'نشط' : 'معطل'} · الدور: ${account.role === 'admin' ? 'مسؤول' : 'متدرب'}.`,
      actor: actorSession.username,
      severity: 'info',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, user: sanitizeUserForClient(account), message: `تم تحديث بيانات ${targetUsername}.` });
});

app.delete('/api/admin/users/:username', requireAdmin, (req, res) => {
  const targetUsername = String(req.params.username || '').trim();
  const actorSession = res.locals.session as VerifiedSession;
  if (targetUsername === actorSession.username) {
    res.status(400).json({ ok: false, error: 'لا يمكن حذف الحساب المسجل دخوله حالياً.' });
    return;
  }
  const account = store.users.get(targetUsername);
  if (!account) {
    res.status(404).json({ ok: false, error: 'المستخدم غير موجود.' });
    return;
  }
  if (account.role === 'admin') {
    const otherAdmins = Array.from(store.users.values()).filter(
      (u) => u.username !== targetUsername && u.role === 'admin' && u.isActive !== false,
    );
    if (otherAdmins.length === 0) {
      res.status(400).json({ ok: false, error: 'لا يمكن حذف آخر مسؤول نشط في المنصة.' });
      return;
    }
  }

  store.users.delete(targetUsername);
  store.chatHistories.delete(targetUsername);
  delete store.savedCourses[targetUsername];

  recordActivity(
    {
      type: 'user',
      title: `حذف المستخدم ${targetUsername}`,
      description: `تمت إزالة حساب ${account.fullName} من المنصة.`,
      actor: actorSession.username,
      severity: 'warning',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, message: `تم حذف الحساب ${targetUsername} بنجاح.` });
});

app.post('/api/admin/agents', requireAdmin, (req, res) => {
  const { name, roleTitle, description, systemPrompt, model, status, isDefault } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanRole = String(roleTitle || '').trim() || 'مساعد أكاديمي متخصص';
  const cleanDesc = String(description || '').trim();
  const cleanPrompt = String(systemPrompt || '').trim();
  const safeModel = ALLOWED_AGENT_MODELS.has(String(model || '').trim())
    ? String(model).trim()
    : 'gemini-3.5-flash-lite';
  const agentStatus: 'active' | 'paused' = status === 'paused' ? 'paused' : 'active';

  if (cleanName.length < 2 || cleanDesc.length < 4) {
    res.status(400).json({ ok: false, error: 'أدخل اسم الوكيل ووصف وظيفته بشكل واضح.' });
    return;
  }

  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const id = `agent-${slug || 'custom'}-${crypto.randomBytes(2).toString('hex')}`;

  if (Boolean(isDefault)) {
    for (const a of store.agents) a.isDefault = false;
  }

  const newAgent: AiAgentRecord = {
    id,
    name: cleanName,
    roleTitle: cleanRole,
    description: cleanDesc,
    systemPrompt: cleanPrompt || cleanDesc,
    model: safeModel,
    status: agentStatus,
    conversationsCount: 0,
    messagesCount: 0,
    lastUsedAt: null,
    createdAt: new Date().toISOString(),
    isDefault: Boolean(isDefault),
  };

  store.agents.unshift(newAgent);
  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'agent',
      title: `إنشاء وكيل ذكي (${cleanName})`,
      description: `${cleanRole} — الحالة: ${agentStatus === 'active' ? 'نشط' : 'متوقف'}.`,
      actor,
      severity: 'success',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, agent: newAgent, message: `تم إنشاء الوكيل "${cleanName}" بنجاح.` });
});

app.put('/api/admin/agents/:id', requireAdmin, (req, res) => {
  const agentId = String(req.params.id || '').trim();
  const agent = store.agents.find((a) => a.id === agentId);
  if (!agent) {
    res.status(404).json({ ok: false, error: 'الوكيل غير موجود.' });
    return;
  }

  const { name, roleTitle, description, systemPrompt, model, status, isDefault } = req.body || {};
  if (typeof name === 'string' && name.trim()) agent.name = name.trim();
  if (typeof roleTitle === 'string' && roleTitle.trim()) agent.roleTitle = roleTitle.trim();
  if (typeof description === 'string' && description.trim()) agent.description = description.trim();
  if (typeof systemPrompt === 'string' && systemPrompt.trim()) agent.systemPrompt = systemPrompt.trim();
  if (typeof model === 'string' && ALLOWED_AGENT_MODELS.has(model.trim())) {
    agent.model = model.trim();
  }
  if (status === 'active' || status === 'paused') {
    if (status === 'paused') {
      const otherActive = store.agents.some((a) => a.id !== agentId && a.status === 'active');
      if (!otherActive) {
        res.status(400).json({ ok: false, error: 'يجب إبقاء وكيل واحد نشط على الأقل للمنصة.' });
        return;
      }
    }
    agent.status = status;
  }
  if (isDefault === true) {
    for (const a of store.agents) a.isDefault = a.id === agentId;
  }

  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'agent',
      title: `تحديث الوكيل الذكي (${agent.name})`,
      description: `الحالة: ${agent.status === 'active' ? 'نشط' : 'متوقف'} · النموذج: ${agent.model}.`,
      actor,
      severity: 'info',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, agent, message: `تم تحديث بيانات الوكيل "${agent.name}".` });
});

app.delete('/api/admin/agents/:id', requireAdmin, (req, res) => {
  const agentId = String(req.params.id || '').trim();
  if (store.agents.length <= 1) {
    res.status(400).json({ ok: false, error: 'لا يمكن حذف آخر وكيل ذكي في المنصة.' });
    return;
  }
  const idx = store.agents.findIndex((a) => a.id === agentId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: 'الوكيل غير موجود.' });
    return;
  }
  const [removed] = store.agents.splice(idx, 1);
  if (removed.isDefault && store.agents[0]) {
    store.agents[0].isDefault = true;
    store.agents[0].status = 'active';
  }
  if (!store.agents.some((a) => a.status === 'active') && store.agents[0]) {
    store.agents[0].status = 'active';
  }

  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'agent',
      title: `حذف الوكيل الذكي (${removed.name})`,
      description: `تمت إزالة الوكيل ${removed.name} من قائمة الوكلاء.`,
      actor,
      severity: 'warning',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, message: `تم حذف الوكيل "${removed.name}".` });
});

app.delete('/api/admin/conversations/:username', requireAdmin, (req, res) => {
  const targetUsername = String(req.params.username || '').trim();
  if (!targetUsername) {
    res.status(400).json({ ok: false, error: 'اسم المستخدم غير صالح.' });
    return;
  }
  store.chatHistories.delete(targetUsername);
  const actor = res.locals.session?.username || 'admin';
  recordActivity(
    {
      type: 'chat',
      title: `مسح سجل محادثة (${targetUsername})`,
      description: `قام المسؤول بتنظيف سجل المحادثة للمستخدم ${targetUsername}.`,
      actor,
      severity: 'info',
    },
    false,
  );
  saveStore();
  res.json({ ok: true, message: `تم مسح محادثة ${targetUsername} بنجاح.` });
});

app.post('/api/admin/notifications/read', requireAdmin, (req, res) => {
  const { id, all, ids } = req.body || {};
  const set = new Set(store.readNotificationIds);
  if (all && Array.isArray(ids)) {
    for (const item of ids) {
      if (typeof item === 'string' && item) set.add(item);
    }
  } else if (typeof id === 'string' && id) {
    set.add(id);
  }
  store.readNotificationIds = Array.from(set).slice(-200);
  saveStore();
  res.json({ ok: true, notifications: buildAdminNotifications() });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(3000, '0.0.0.0', () => {
    console.log('acadex server running on http://0.0.0.0:3000');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
