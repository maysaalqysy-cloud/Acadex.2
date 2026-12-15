import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface Course {
  course_id: number;
  code: string;
  title: string;
  level: string;
  fee_jod: number;
  duration_weeks: number;
  track_name: string;
  certificate_type: string;
}

export interface Section {
  section_id: number;
  course_code: string;
  section_name: string;
  days_time: string;
  room: string;
  instructor: string;
  training_mode: string;
  total_seats: number;
  available_seats: number;
}

export interface Student {
  student_id: number;
  student_code: string;
  display_label: string;
  academic_track: string;
  attendance_rate: number;
  completed_assignments: number;
  total_assignments: number;
  enrolled_section_id: number | null;
  student_category: string;
  track_or_major: string;
  course_goal: string;
  payment_status: string;
}

export interface Approval {
  approval_id: number;
  request_type: string;
  student_code: string;
  section_id: number;
  proposed_fee_jod: number;
  summary_ar: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
  updated_at?: string;
  submitted_by?: string;
  note?: string;
}

export interface Enrollment {
  enrollment_id: number;
  approval_id: number;
  student_code: string;
  section_id: number;
  fee_jod: number;
  receipt_path: string;
  created_at: string;
  receipt_label?: string;
  receipt_title?: string;
  receipt_status?: string;
  receipt_note?: string;
  receipt_content?: string;
}

export interface UserAccount {
  username: string;
  password?: string;
  passwordHash: string;
  fullName: string;
  role: 'admin' | 'student';
  email: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AiAgentRecord {
  id: string;
  name: string;
  roleTitle: string;
  description: string;
  systemPrompt: string;
  model: string;
  status: 'active' | 'paused';
  conversationsCount: number;
  messagesCount: number;
  lastUsedAt: string | null;
  createdAt: string;
  isDefault?: boolean;
}

export type ActivityCategory = 'user' | 'agent' | 'settings' | 'chat' | 'system' | 'academic';
export type ActivitySeverity = 'info' | 'success' | 'warning' | 'error';

export interface ActivityLogEntry {
  id: string;
  type: ActivityCategory;
  title: string;
  description: string;
  actor: string;
  severity: ActivitySeverity;
  createdAt: string;
}

export interface DailyStatBucket {
  logins: number;
  conversations: number;
  messages: number;
  actions: number;
}

export interface ToolLogEntry {
  tool?: string;
  args?: Record<string, unknown>;
  output?: unknown;
  api_error?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  logs: ToolLogEntry[];
  sources?: GroundingSource[];
  searchQueries?: string[];
  agentId?: string;
  agentName?: string;
  createdAt?: string;
}

export interface MenuLabels {
  tab1: string;
  admin_chat: string;
  tab3: string;
  tab_plan: string;
  tab2: string;
  tab4: string;
  tab5: string;
}

export interface AcademySettings {
  academy_name: string;
  academy_policy: string;
  menu_labels: MenuLabels;
}

const DEFAULT_MENU_LABELS: MenuLabels = {
  tab1: '💬 الاستقبال والتسجيل الذكي',
  admin_chat: '💬 شات المسؤول الخاص',
  tab3: '📚 الدورات والشُعب التدريبية',
  tab_plan: '📋 دوراتي وحالة الطلبات',
  tab2: '👥 ملفات المتدربين (إدارة)',
  tab4: '✅ الموافقات والإيصالات (إدارة)',
  tab5: '🛠️ إعدادات القوائم والأكاديمية (إدارة)',
};

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyUserPassword(plain: string, account: UserAccount): boolean {
  if (!plain) return false;
  if (account.passwordHash && account.passwordHash.startsWith('scrypt$')) {
    const parts = account.passwordHash.split('$');
    if (parts.length === 3) {
      const [, salt, hexHash] = parts;
      const derived = crypto.scryptSync(plain, salt, 64);
      const stored = Buffer.from(hexHash, 'hex');
      if (derived.length === stored.length && crypto.timingSafeEqual(derived, stored)) {
        return true;
      }
    }
  }
  if (account.password && account.password === plain) {
    account.passwordHash = hashPassword(plain);
    delete account.password;
    return true;
  }
  return false;
}

function createInitialCourses(): Course[] {
  return [
    { course_id: 1, code: 'CS101', title: 'أساسيات البرمجة بلغة Python', level: 'مبتدئ', fee_jod: 65.0, duration_weeks: 6, track_name: 'هندسة البرمجيات والويب', certificate_type: 'شهادة إتمام معتمدة' },
    { course_id: 2, code: 'AI202', title: 'مقدمة في الذكاء الاصطناعي والوكلاء', level: 'متوسط', fee_jod: 85.0, duration_weeks: 8, track_name: 'الذكاء الاصطناعي والبيانات', certificate_type: 'شهادة إتمام + مشروع تطبيقي' },
    { course_id: 3, code: 'DB201', title: 'قواعد البيانات ونمذجة البيانات SQL', level: 'متوسط', fee_jod: 70.0, duration_weeks: 6, track_name: 'قواعد البيانات والبيانات', certificate_type: 'شهادة إتمام معتمدة' },
    { course_id: 4, code: 'DB302', title: 'إدارة قواعد البيانات وتحسين الاستعلامات', level: 'متقدم', fee_jod: 85.0, duration_weeks: 8, track_name: 'قواعد البيانات والبيانات', certificate_type: 'شهادة إتمام + تطبيق عملي' },
    { course_id: 5, code: 'BI240', title: 'تحليل البيانات وبناء لوحات المتابعة', level: 'متوسط', fee_jod: 80.0, duration_weeks: 6, track_name: 'الذكاء الاصطناعي والبيانات', certificate_type: 'شهادة إتمام معتمدة' },
    { course_id: 6, code: 'WEB210', title: 'تطوير مواقع وتطبيقات الويب', level: 'مبتدئ - متوسط', fee_jod: 75.0, duration_weeks: 7, track_name: 'هندسة البرمجيات والويب', certificate_type: 'شهادة إتمام + مشروع ويب' },
    { course_id: 7, code: 'DS230', title: 'هياكل البيانات والخوارزميات العملية', level: 'متوسط', fee_jod: 75.0, duration_weeks: 6, track_name: 'هندسة البرمجيات والويب', certificate_type: 'شهادة إتمام معتمدة' },
    { course_id: 8, code: 'SEC301', title: 'أمن المعلومات والحماية السيبرانية', level: 'متقدم', fee_jod: 90.0, duration_weeks: 8, track_name: 'الشبكات والأمن السيبراني', certificate_type: 'شهادة إتمام + مختبر عملي' },
  ];
}

function createInitialSections(): Section[] {
  return [
    { section_id: 1, course_code: 'CS101', section_name: 'شعبة بايثون المسائية A', days_time: 'أحد وثلاثاء وخميس | 17:30 - 19:00', room: 'مختبر البرمجة 1', total_seats: 25, available_seats: 18, instructor: 'مجهول', training_mode: 'حضوري' },
    { section_id: 2, course_code: 'AI202', section_name: 'شعبة الذكاء الاصطناعي والوكلاء A', days_time: 'أحد وثلاثاء | 18:00 - 20:00', room: 'مختبر الذكاء الاصطناعي', total_seats: 24, available_seats: 16, instructor: 'مجهول', training_mode: 'حضوري' },
    { section_id: 3, course_code: 'DB201', section_name: 'شعبة قواعد البيانات SQL المسائية A', days_time: 'أحد وثلاثاء | 17:30 - 19:30', room: 'مختبر قواعد البيانات 1', total_seats: 30, available_seats: 24, instructor: 'مجهول', training_mode: 'حضوري' },
    { section_id: 4, course_code: 'DB302', section_name: 'شعبة إدارة قواعد البيانات A', days_time: 'أحد وخميس | 18:00 - 20:00', room: 'مختبر قواعد البيانات 2', total_seats: 25, available_seats: 20, instructor: 'مجهول', training_mode: 'حضوري' },
    { section_id: 5, course_code: 'BI240', section_name: 'شعبة تحليل البيانات ولوحات المتابعة A', days_time: 'إثنين وأربعاء | 16:30 - 18:30', room: 'مختبر البيانات', total_seats: 30, available_seats: 24, instructor: 'مجهول', training_mode: 'أونلاين' },
    { section_id: 6, course_code: 'WEB210', section_name: 'شعبة تطوير الويب الحديثة A', days_time: 'أحد وثلاثاء | 17:30 - 19:30', room: 'مختبر البرمجة 3', total_seats: 30, available_seats: 26, instructor: 'مجهول', training_mode: 'حضوري' },
    { section_id: 7, course_code: 'DS230', section_name: 'شعبة هياكل البيانات والخوارزميات A', days_time: 'السبت | 11:00 - 14:00', room: 'مختبر البرمجة 2', total_seats: 28, available_seats: 22, instructor: 'مجهول', training_mode: 'مدمج' },
    { section_id: 8, course_code: 'SEC301', section_name: 'شعبة أمن المعلومات والحماية A', days_time: 'إثنين وأربعاء | 18:00 - 20:00', room: 'مختبر الأمن السيبراني', total_seats: 25, available_seats: 19, instructor: 'مجهول', training_mode: 'حضوري' },
  ];
}

function createInitialStudents(): Student[] {
  return [
    { student_id: 1, student_code: 'STU-101', display_label: 'متدرب افتراضي 101', academic_track: 'علوم الحاسوب', attendance_rate: 92.0, completed_assignments: 5, total_assignments: 5, enrolled_section_id: null, student_category: 'متدرب منتظم', track_or_major: 'متوسط', course_goal: '94%', payment_status: 'نشط' },
    { student_id: 2, student_code: 'STU-102', display_label: 'متدرب افتراضي 102', academic_track: 'هندسة البرمجيات', attendance_rate: 64.0, completed_assignments: 2, total_assignments: 5, enrolled_section_id: 3, student_category: 'متدرب جديد', track_or_major: 'مبتدئ', course_goal: '89%', payment_status: 'قيد التسجيل' },
    { student_id: 3, student_code: 'STU-103', display_label: 'متدرب افتراضي 103', academic_track: 'نظم المعلومات', attendance_rate: 88.0, completed_assignments: 4, total_assignments: 5, enrolled_section_id: null, student_category: 'مسار مهني', track_or_major: 'متقدم', course_goal: '97%', payment_status: 'نشط' },
    { student_id: 4, student_code: 'STU-104', display_label: 'متدرب افتراضي 104', academic_track: 'هندسة الحاسوب', attendance_rate: 55.0, completed_assignments: 1, total_assignments: 5, enrolled_section_id: 1, student_category: 'متوسط', track_or_major: 'متوسط', course_goal: '94%', payment_status: 'نشط' },
  ];
}

function createInitialUsers(): Map<string, UserAccount> {
  const adminUsername = (process.env.ADMIN_USERNAME || 'admin').trim() || 'admin';
  const adminPass = (process.env.ADMIN_PASSCODE || 'acadex-admin').trim() || 'acadex-admin';
  const nowIso = new Date().toISOString();
  const users = new Map<string, UserAccount>();
  users.set(adminUsername, {
    username: adminUsername,
    passwordHash: hashPassword(adminPass),
    fullName: 'مدير الأكاديمية',
    role: 'admin',
    email: 'admin@acadex.local',
    isActive: true,
    createdAt: nowIso,
    lastLoginAt: null,
  });
  users.set('student', {
    username: 'student',
    passwordHash: hashPassword('1234'),
    fullName: 'متدرب افتراضي 101',
    role: 'student',
    email: 'student@acadex.local',
    isActive: true,
    createdAt: nowIso,
    lastLoginAt: null,
  });
  return users;
}

function createInitialAgents(): AiAgentRecord[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'acadex-main',
      name: 'المساعد الأكاديمي Acadex',
      roleTitle: 'الاستقبال والتسجيل الذكي',
      description: 'يرد على استفسارات المتدربين حول الدورات والشُعب والمقاعد المتاحة ويرفع طلبات التسجيل الرسمية للإدارة.',
      systemPrompt: 'Focus on accurate course fees, schedules, available seats, student standing, and creating enrollment approval requests when requested.',
      model: 'gemini-3.5-flash-lite',
      status: 'active',
      conversationsCount: 0,
      messagesCount: 0,
      lastUsedAt: null,
      createdAt: nowIso,
      isDefault: true,
    },
    {
      id: 'acadex-advisor',
      name: 'مستشار المسارات الأكاديمية',
      roleTitle: 'التوجيه المهني وبناء الخطط',
      description: 'يساعد المتدربين والإدارة في ترشيح المسارات التدريبية الأنسب ومراجعة تقدم الالتزام والواجبات.',
      systemPrompt: 'Act as a concise academic path advisor analyzing student level, attendance, and matching training tracks cleanly.',
      model: 'gemini-3.5-flash-lite',
      status: 'active',
      conversationsCount: 0,
      messagesCount: 0,
      lastUsedAt: null,
      createdAt: nowIso,
      isDefault: false,
    },
  ];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'acadex-store.json');
const SESSION_SECRET_FILE = path.join(DATA_DIR, '.session-secret');

export function getSessionSigningSecret(): string {
  const envSecret = (process.env.ACADEX_SESSION_SECRET || '').trim();
  if (envSecret) return envSecret;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(SESSION_SECRET_FILE)) {
      const existing = fs.readFileSync(SESSION_SECRET_FILE, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SESSION_SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

interface PersistedSnapshot {
  courses?: Course[];
  sections?: Section[];
  students?: Student[];
  approvals?: Approval[];
  enrollments?: Enrollment[];
  savedCourses?: Record<string, string[]>;
  chatHistories?: Record<string, ChatMessage[]>;
  userPasswords?: Record<string, string>;
  users?: UserAccount[];
  agents?: AiAgentRecord[];
  activityLogs?: ActivityLogEntry[];
  dailyStats?: Record<string, DailyStatBucket>;
  readNotificationIds?: string[];
  nextIds?: {
    course: number;
    section: number;
    approval: number;
    enrollment: number;
  };
  settings?: AcademySettings;
}

export const store = {
  courses: createInitialCourses(),
  sections: createInitialSections(),
  students: createInitialStudents(),
  approvals: [] as Approval[],
  enrollments: [] as Enrollment[],
  savedCourses: {} as Record<string, string[]>,
  users: createInitialUsers(),
  agents: createInitialAgents(),
  activityLogs: [] as ActivityLogEntry[],
  dailyStats: {} as Record<string, DailyStatBucket>,
  readNotificationIds: [] as string[],
  chatHistories: new Map<string, ChatMessage[]>(),
  resetCodes: new Map<string, { code: string; username: string }>(),
  nextIds: {
    course: 9,
    section: 9,
    approval: 1,
    enrollment: 1,
  },
  settings: {
    academy_name: 'أكاديمية المنارة للتدريب والدورات — acadex',
    academy_policy: 'التثبيت النهائي في الدورة يتم بعد اعتماد إدارة الأكاديمية، والواجبات والاختبارات لا تُحل نيابة عن المتدرب.',
    menu_labels: { ...DEFAULT_MENU_LABELS },
  } as AcademySettings,
};

export function todayDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function bumpDailyStat(field: keyof DailyStatBucket, dateKey = todayDateKey()): void {
  if (!store.dailyStats[dateKey]) {
    store.dailyStats[dateKey] = { logins: 0, conversations: 0, messages: 0, actions: 0 };
  }
  store.dailyStats[dateKey][field] += 1;
}

export function recordActivity(
  entry: Omit<ActivityLogEntry, 'id' | 'createdAt'> & { createdAt?: string },
  persist = true,
): ActivityLogEntry {
  const item: ActivityLogEntry = {
    id: crypto.randomUUID(),
    type: entry.type,
    title: entry.title,
    description: entry.description,
    actor: entry.actor,
    severity: entry.severity,
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  store.activityLogs.unshift(item);
  if (store.activityLogs.length > 250) {
    store.activityLogs.length = 250;
  }
  bumpDailyStat('actions', item.createdAt.slice(0, 10));
  if (persist) {
    saveStore();
  }
  return item;
}

export function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const chatObj: Record<string, ChatMessage[]> = {};
    for (const [k, v] of store.chatHistories.entries()) {
      chatObj[k] = v;
    }
    const usersList: UserAccount[] = Array.from(store.users.values()).map((u) => ({
      username: u.username,
      passwordHash: u.passwordHash || (u.password ? hashPassword(u.password) : hashPassword('1234')),
      fullName: u.fullName || u.username,
      role: u.role,
      email: u.email,
      isActive: u.isActive !== false,
      createdAt: u.createdAt || new Date().toISOString(),
      lastLoginAt: u.lastLoginAt || null,
    }));
    const snapshot: PersistedSnapshot = {
      courses: store.courses,
      sections: store.sections,
      students: store.students,
      approvals: store.approvals,
      enrollments: store.enrollments,
      savedCourses: store.savedCourses,
      chatHistories: chatObj,
      users: usersList,
      agents: store.agents,
      activityLogs: store.activityLogs,
      dailyStats: store.dailyStats,
      readNotificationIds: store.readNotificationIds,
      nextIds: store.nextIds,
      settings: store.settings,
    };
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(snapshot, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

function loadStore(): void {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      saveStore();
      return;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as PersistedSnapshot;
    if (Array.isArray(parsed.courses)) store.courses = parsed.courses;
    if (Array.isArray(parsed.sections)) store.sections = parsed.sections;
    if (Array.isArray(parsed.students)) store.students = parsed.students;
    if (Array.isArray(parsed.approvals)) store.approvals = parsed.approvals;
    if (Array.isArray(parsed.enrollments)) store.enrollments = parsed.enrollments;
    if (parsed.savedCourses && typeof parsed.savedCourses === 'object') {
      store.savedCourses = parsed.savedCourses;
    }
    if (parsed.chatHistories && typeof parsed.chatHistories === 'object') {
      store.chatHistories.clear();
      for (const [k, v] of Object.entries(parsed.chatHistories)) {
        if (Array.isArray(v)) store.chatHistories.set(k, v);
      }
    }
    if (Array.isArray(parsed.users) && parsed.users.length > 0) {
      store.users.clear();
      for (const u of parsed.users) {
        if (!u || !u.username) continue;
        store.users.set(u.username, {
          username: u.username,
          password: u.password,
          passwordHash: u.passwordHash || (u.password ? hashPassword(u.password) : hashPassword('1234')),
          fullName: u.fullName || u.username,
          role: u.role === 'admin' ? 'admin' : 'student',
          email: u.email || `${u.username}@acadex.local`,
          isActive: u.isActive !== false,
          createdAt: u.createdAt || new Date().toISOString(),
          lastLoginAt: u.lastLoginAt || null,
        });
      }
      // Guarantee configured admin account exists
      const adminUsername = (process.env.ADMIN_USERNAME || 'admin').trim() || 'admin';
      if (!store.users.has(adminUsername)) {
        const adminPass = (process.env.ADMIN_PASSCODE || 'acadex-admin').trim() || 'acadex-admin';
        store.users.set(adminUsername, {
          username: adminUsername,
          passwordHash: hashPassword(adminPass),
          fullName: 'مدير الأكاديمية',
          role: 'admin',
          email: 'admin@acadex.local',
          isActive: true,
          createdAt: new Date().toISOString(),
          lastLoginAt: null,
        });
      }
    } else if (parsed.userPasswords && typeof parsed.userPasswords === 'object') {
      for (const [username, pw] of Object.entries(parsed.userPasswords)) {
        const account = store.users.get(username);
        if (account && typeof pw === 'string' && pw) {
          account.passwordHash = hashPassword(pw);
          delete account.password;
        }
      }
    }
    if (Array.isArray(parsed.agents) && parsed.agents.length > 0) {
      store.agents = parsed.agents;
    }
    if (Array.isArray(parsed.activityLogs)) {
      store.activityLogs = parsed.activityLogs;
    }
    if (parsed.dailyStats && typeof parsed.dailyStats === 'object') {
      store.dailyStats = parsed.dailyStats;
    }
    if (Array.isArray(parsed.readNotificationIds)) {
      store.readNotificationIds = parsed.readNotificationIds;
    }
    if (parsed.nextIds) {
      store.nextIds = {
        course: Number(parsed.nextIds.course ?? 9),
        section: Number(parsed.nextIds.section ?? 9),
        approval: Number(parsed.nextIds.approval ?? 1),
        enrollment: Number(parsed.nextIds.enrollment ?? 1),
      };
    }
    const maxApprovalId = store.approvals.reduce((max, a) => Math.max(max, Number(a.approval_id || 0)), 0);
    if (store.nextIds.approval <= maxApprovalId) {
      store.nextIds.approval = maxApprovalId + 1;
    }
    const maxEnrollmentId = store.enrollments.reduce((max, e) => Math.max(max, Number(e.enrollment_id || 0)), 0);
    if (store.nextIds.enrollment <= maxEnrollmentId) {
      store.nextIds.enrollment = maxEnrollmentId + 1;
    }
    if (parsed.settings) {
      store.settings = {
        academy_name: parsed.settings.academy_name || store.settings.academy_name,
        academy_policy: parsed.settings.academy_policy || store.settings.academy_policy,
        menu_labels: {
          ...DEFAULT_MENU_LABELS,
          ...(parsed.settings.menu_labels || {}),
        },
      };
    }
  } catch (err) {
    console.error('Failed to load persisted store:', err);
  }
}

loadStore();

export function resetStore(actor = 'admin'): void {
  store.courses = createInitialCourses();
  store.sections = createInitialSections();
  store.students = createInitialStudents();
  store.approvals = [];
  store.enrollments = [];
  store.savedCourses = {};
  store.chatHistories.clear();
  store.nextIds = {
    course: 9,
    section: 9,
    approval: 1,
    enrollment: 1,
  };
  recordActivity(
    {
      type: 'settings',
      title: 'إعادة ضبط قاعدة البيانات الأكاديمية',
      description: 'تمت استعادة الدورات والشُعب والبيانات الافتراضية الثمانية.',
      actor,
      severity: 'warning',
    },
    false,
  );
  saveStore();
}

export function getOrCreateUserChat(username: string, _role: 'admin' | 'student', _gov: string): ChatMessage[] {
  const existing = store.chatHistories.get(username);
  if (existing && existing.length > 0) {
    return existing;
  }
  const defaultAgent = store.agents.find((a) => a.status === 'active') || store.agents[0];
  const initial: ChatMessage[] = [
    {
      role: 'assistant',
      content: 'أهلاً، أنا Acadex، مساعدك الأكاديمي الذكي، هنا لأجعل رحلتك الجامعية أسهل وأكثر تنظيماً.',
      logs: [],
      agentId: defaultAgent?.id || 'acadex-main',
      agentName: defaultAgent?.name || 'المساعد الأكاديمي Acadex',
      createdAt: new Date().toISOString(),
    },
  ];
  store.chatHistories.set(username, initial);
  saveStore();
  return initial;
}
