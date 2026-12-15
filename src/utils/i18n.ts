import type {
  ActivityLogEntry,
  AdminNotification,
  AppLanguage,
  Enrollment,
} from '../types';

export function t(lang: AppLanguage, ar: string, en: string): string {
  return lang === 'en' ? en : ar;
}

/**
 * Converts Eastern Arabic-Indic / Extended Arabic-Indic numerals to standard Western ASCII digits (0-9).
 */
export function toLatinDigits(input: string | number): string {
  const str = String(input ?? '');
  return str
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

export function formatNumber(
  value: number | string,
  lang: AppLanguage,
  options?: Intl.NumberFormatOptions,
): string {
  const num = typeof value === 'number' ? value : Number(toLatinDigits(String(value)));
  if (!Number.isFinite(num)) {
    return lang === 'en' ? toLatinDigits(String(value)) : String(value);
  }
  const formatted = new Intl.NumberFormat('en-US', options).format(num);
  return lang === 'en' ? toLatinDigits(formatted) : formatted;
}

export function formatCurrencyJod(value: number, lang: AppLanguage, decimals?: number): string {
  const opts: Intl.NumberFormatOptions =
    typeof decimals === 'number'
      ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
      : {};
  const numStr = formatNumber(value, lang, opts);
  return lang === 'en' ? `${numStr} JOD` : `${numStr} د.أ`;
}

export function parseDateSafe(input: string | Date | null | undefined): Date | null {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  const raw = String(input).trim();
  if (!raw) return null;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw) ? raw.replace(' ', 'T') : raw;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateTime(
  value: string | Date | null | undefined,
  lang: AppLanguage,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!value) return lang === 'en' ? 'Never' : 'لم يسجل بعد';
  const parsed = parseDateSafe(value);
  if (!parsed) {
    return lang === 'en' ? toLatinDigits(String(value)) : String(value);
  }
  const fmtOptions: Intl.DateTimeFormatOptions = options || {
    dateStyle: 'short',
    timeStyle: 'short',
  };
  const formatted = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-JO', fmtOptions).format(
    parsed,
  );
  return lang === 'en' ? toLatinDigits(formatted) : formatted;
}

export function formatDateOnly(
  value: string | Date | null | undefined,
  lang: AppLanguage,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!value) return '—';
  const parsed = parseDateSafe(value);
  if (!parsed) {
    return lang === 'en' ? toLatinDigits(String(value)) : String(value);
  }
  const formatted = new Intl.DateTimeFormat(
    lang === 'en' ? 'en-US' : 'ar-JO',
    options || { month: 'short', day: 'numeric', year: 'numeric' },
  ).format(parsed);
  return lang === 'en' ? toLatinDigits(formatted) : formatted;
}

export function formatTimeOnly(
  value: string | Date | null | undefined,
  lang: AppLanguage,
): string {
  if (!value) return '—';
  const parsed = parseDateSafe(value);
  if (!parsed) {
    return lang === 'en' ? toLatinDigits(String(value)) : String(value);
  }
  const formatted = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-JO', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
  return lang === 'en' ? toLatinDigits(formatted) : formatted;
}

export function formatTextNumbers(text: string, lang: AppLanguage): string {
  return lang === 'en' ? toLatinDigits(text) : text;
}

const COURSE_TITLES_EN: Record<string, string> = {
  CS101: 'Python Programming Fundamentals',
  AI202: 'Introduction to AI & Autonomous Agents',
  DB201: 'Databases & SQL Data Modeling',
  DB302: 'Database Administration & Query Tuning',
  BI240: 'Data Analytics & Dashboard Design',
  WEB210: 'Web Applications & Site Development',
  DS230: 'Practical Data Structures & Algorithms',
  SEC301: 'Information Security & Cyber Defense',
};

const COURSE_TITLE_EXACT_EN: Record<string, string> = {
  'أساسيات البرمجة بلغة Python': 'Python Programming Fundamentals',
  'مقدمة في الذكاء الاصطناعي والوكلاء': 'Introduction to AI & Autonomous Agents',
  'قواعد البيانات ونمذجة البيانات SQL': 'Databases & SQL Data Modeling',
  'إدارة قواعد البيانات وتحسين الاستعلامات': 'Database Administration & Query Tuning',
  'تحليل البيانات وبناء لوحات المتابعة': 'Data Analytics & Dashboard Design',
  'تطوير مواقع وتطبيقات الويب': 'Web Applications & Site Development',
  'هياكل البيانات والخوارزميات العملية': 'Practical Data Structures & Algorithms',
  'أمن المعلومات والحماية السيبرانية': 'Information Security & Cyber Defense',
};

export function localizeCourseTitle(
  code: string | undefined,
  rawTitle: string,
  lang: AppLanguage,
): string {
  if (lang !== 'en') return rawTitle;
  const trimmed = rawTitle.trim();
  if (COURSE_TITLE_EXACT_EN[trimmed]) return COURSE_TITLE_EXACT_EN[trimmed];
  if (code && COURSE_TITLES_EN[code.trim().toUpperCase()] && /[\u0600-\u06FF]/.test(trimmed)) {
    return COURSE_TITLES_EN[code.trim().toUpperCase()];
  }
  return toLatinDigits(trimmed);
}

const TRACK_EN: Record<string, string> = {
  'هندسة البرمجيات والويب': 'Software & Web Engineering',
  'الذكاء الاصطناعي والبيانات': 'AI & Data Science',
  'قواعد البيانات والبيانات': 'Databases & Data',
  'الشبكات والأمن السيبراني': 'Networks & Cybersecurity',
  'علوم الحاسوب': 'Computer Science',
  'هندسة البرمجيات': 'Software Engineering',
  'نظم المعلومات': 'Information Systems',
  'هندسة الحاسوب': 'Computer Engineering',
};

export function localizeTrack(track: string, lang: AppLanguage): string {
  if (lang !== 'en') return track;
  return TRACK_EN[track.trim()] || toLatinDigits(track);
}

const LEVEL_EN: Record<string, string> = {
  مبتدئ: 'Beginner',
  متوسط: 'Intermediate',
  متقدم: 'Advanced',
  'مبتدئ - متوسط': 'Beginner - Intermediate',
};

export function localizeLevel(level: string, lang: AppLanguage): string {
  if (lang !== 'en') return level;
  return LEVEL_EN[level.trim()] || toLatinDigits(level);
}

const TRAINING_MODE_EN: Record<string, string> = {
  حضوري: 'In-Person',
  أونلاين: 'Online',
  مدمج: 'Hybrid',
};

export function localizeTrainingMode(mode: string, lang: AppLanguage): string {
  if (lang !== 'en') return mode;
  return TRAINING_MODE_EN[mode.trim()] || toLatinDigits(mode);
}

const CERT_TYPE_EN: Record<string, string> = {
  'شهادة إتمام معتمدة': 'Accredited Completion Certificate',
  'شهادة إتمام + مشروع تطبيقي': 'Completion Certificate + Applied Project',
  'شهادة إتمام + تطبيق عملي': 'Completion Certificate + Practical Lab',
  'شهادة إتمام + مشروع ويب': 'Completion Certificate + Web Project',
  'شهادة إتمام + مختبر عملي': 'Completion Certificate + Hands-on Lab',
};

export function localizeCertificateType(cert: string, lang: AppLanguage): string {
  if (lang !== 'en') return cert;
  return CERT_TYPE_EN[cert.trim()] || toLatinDigits(cert);
}

export function localizeInstructor(instructor: string, lang: AppLanguage): string {
  if (lang !== 'en') return instructor;
  const trimmed = instructor.trim();
  if (!trimmed || trimmed === 'مجهول' || trimmed === 'غير محدد') return 'TBA';
  return toLatinDigits(trimmed);
}

const SECTION_NAME_EN: Record<string, string> = {
  'شعبة بايثون المسائية A': 'Python Evening Section A',
  'شعبة الذكاء الاصطناعي والوكلاء A': 'AI & Agents Section A',
  'شعبة قواعد البيانات SQL المسائية A': 'SQL Databases Evening Section A',
  'شعبة إدارة قواعد البيانات A': 'Database Admin Section A',
  'شعبة تحليل البيانات ولوحات المتابعة A': 'Data Analytics & Dashboards Section A',
  'شعبة تطوير الويب الحديثة A': 'Modern Web Dev Section A',
  'شعبة هياكل البيانات والخوارزميات A': 'Data Structures & Algorithms Section A',
  'شعبة أمن المعلومات والحماية A': 'InfoSec & Cyber Defense Section A',
  'شعبة مسائية A': 'Evening Section A',
  'شعبة مسائية B': 'Evening Section B',
  'شعبة صباحية A': 'Morning Section A',
};

export function localizeSectionName(name: string, lang: AppLanguage): string {
  if (lang !== 'en') return name;
  const trimmed = name.trim();
  if (SECTION_NAME_EN[trimmed]) return SECTION_NAME_EN[trimmed];
  return toLatinDigits(
    trimmed
      .replace(/^شعبة\s+/, 'Section ')
      .replace(/المسائية/g, 'Evening')
      .replace(/الصباحية/g, 'Morning'),
  );
}

export function localizeDaysTime(daysTime: string, lang: AppLanguage): string {
  if (lang !== 'en') return daysTime;
  let out = toLatinDigits(daysTime);
  const replacements: Array<[RegExp, string]> = [
    [/أحد وثلاثاء وخميس/g, 'Sun, Tue & Thu'],
    [/أحد وثلاثاء/g, 'Sun & Tue'],
    [/أحد وخميس/g, 'Sun & Thu'],
    [/إثنين وأربعاء/g, 'Mon & Wed'],
    [/اثنين وأربعاء/g, 'Mon & Wed'],
    [/السبت/g, 'Saturday'],
    [/سبت/g, 'Sat'],
    [/الأحد|أحد/g, 'Sun'],
    [/الإثنين|إثنين|الاثنين|اثنين/g, 'Mon'],
    [/الثلاثاء|ثلاثاء/g, 'Tue'],
    [/الأربعاء|أربعاء/g, 'Wed'],
    [/الخميس|خميس/g, 'Thu'],
    [/الجمعة|جمعة/g, 'Fri'],
    [/\s+و\s*/g, ' & '],
  ];
  for (const [rx, rep] of replacements) {
    out = out.replace(rx, rep);
  }
  return out;
}

const ROOM_EN: Record<string, string> = {
  'مختبر البرمجة 1': 'Programming Lab 1',
  'مختبر البرمجة 2': 'Programming Lab 2',
  'مختبر البرمجة 3': 'Programming Lab 3',
  'مختبر الذكاء الاصطناعي': 'AI Lab',
  'مختبر قواعد البيانات 1': 'Database Lab 1',
  'مختبر قواعد البيانات 2': 'Database Lab 2',
  'مختبر البيانات': 'Data Analytics Lab',
  'مختبر الأمن السيبراني': 'Cybersecurity Lab',
  'مختبر التدريب 1': 'Training Lab 1',
};

export function localizeRoom(room: string, lang: AppLanguage): string {
  if (lang !== 'en') return room;
  const trimmed = room.trim();
  if (ROOM_EN[trimmed]) return ROOM_EN[trimmed];
  return toLatinDigits(
    trimmed
      .replace(/^مختبر\s+/, 'Lab ')
      .replace(/^قاعة\s+/, 'Room '),
  );
}

const GOV_EN: Record<string, string> = {
  'عمّان': 'Amman',
  عمان: 'Amman',
  إربد: 'Irbid',
  اربد: 'Irbid',
  الزرقاء: 'Zarqa',
  العقبة: 'Aqaba',
  الكرك: 'Karak',
  'أونلاين (عن بُعد)': 'Online (Remote)',
};

export function localizeGov(gov: string, lang: AppLanguage): string {
  if (lang !== 'en') return gov;
  return GOV_EN[gov.trim()] || gov;
}

const STUDY_MODE_EN: Record<string, string> = {
  مسائي: 'Evening',
  صباحي: 'Morning',
  'نهاية الأسبوع': 'Weekend',
};

export function localizeStudyMode(mode: string, lang: AppLanguage): string {
  if (lang !== 'en') return mode;
  return STUDY_MODE_EN[mode.trim()] || mode;
}

const STUDENT_CATEGORY_EN: Record<string, string> = {
  'متدرب منتظم': 'Regular Trainee',
  'متدرب جديد': 'New Trainee',
  'مسار مهني': 'Career Track',
  متوسط: 'Intermediate',
  نشيط: 'Active',
};

export function localizeStudentCategory(cat: string, lang: AppLanguage): string {
  if (lang !== 'en') return cat;
  return STUDENT_CATEGORY_EN[cat.trim()] || toLatinDigits(cat);
}

const PAYMENT_STATUS_EN: Record<string, string> = {
  نشط: 'Active',
  'قيد التسجيل': 'Pending Registration',
  مدفوع: 'Paid',
  معلق: 'Pending',
  متأخر: 'Overdue',
};

export function localizePaymentStatus(status: string, lang: AppLanguage): string {
  if (lang !== 'en') return status;
  return PAYMENT_STATUS_EN[status.trim()] || toLatinDigits(status);
}

export function localizeStudentLabel(label: string, lang: AppLanguage): string {
  if (lang !== 'en') return label;
  const trimmed = label.trim();
  const match = trimmed.match(/^متدرب افتراضي\s*(\d+)$/);
  if (match) return `Trainee ${toLatinDigits(match[1])}`;
  if (trimmed === 'مدير الأكاديمية') return 'Academy Admin';
  return toLatinDigits(trimmed);
}

export function localizeApprovalStatus(
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string,
  lang: AppLanguage,
): string {
  if (status === 'PENDING') return t(lang, 'معلق', 'Pending');
  if (status === 'APPROVED') return t(lang, 'معتمد', 'Approved');
  if (status === 'REJECTED') return t(lang, 'مرفوض', 'Rejected');
  return status;
}

export function localizeApprovalSummary(
  summary: string,
  lang: AppLanguage,
  courseCode?: string,
  courseTitle?: string,
  sectionName?: string,
): string {
  if (lang !== 'en') return summary;
  const match = summary.match(
    /^طلب تسجيل\s+([^\s]+)\s+في\s+([^\s-]+)\s*-\s*(.+?)\s*\(([^)]+)\)(?:\s*\|\s*ملاحظة:\s*(.*))?$/,
  );
  if (match) {
    const [, stuCode, code, title, secName, note] = match;
    const trTitle = localizeCourseTitle(code, title, 'en');
    const trSec = localizeSectionName(secName, 'en');
    const notePart = note ? ` | Note: ${toLatinDigits(note)}` : '';
    return `Enrollment request for ${stuCode} in ${code} - ${trTitle} (${trSec})${notePart}`;
  }
  if (courseCode && courseTitle && sectionName) {
    return `${courseCode} — ${localizeCourseTitle(courseCode, courseTitle, 'en')} (${localizeSectionName(sectionName, 'en')})`;
  }
  return toLatinDigits(summary);
}

export function localizeAcademyName(name: string, lang: AppLanguage): string {
  if (lang !== 'en') return name;
  if (name.trim() === 'أكاديمية المنارة للتدريب والدورات — acadex') {
    return 'Al-Manara Training Academy — acadex';
  }
  return toLatinDigits(name);
}

export function localizeAcademyPolicy(policy: string, lang: AppLanguage): string {
  if (lang !== 'en') return policy;
  if (
    policy.trim() ===
    'التثبيت النهائي في الدورة يتم بعد اعتماد إدارة الأكاديمية، والواجبات والاختبارات لا تُحل نيابة عن المتدرب.'
  ) {
    return 'Final course enrollment is confirmed after academy administration approval; assignments and exams are never solved on behalf of trainees.';
  }
  return toLatinDigits(policy);
}

const AGENT_NAME_EN: Record<string, string> = {
  'المساعد الأكاديمي Acadex': 'Acadex Academic Assistant',
  'مستشار المسارات الأكاديمية': 'Academic Pathways Advisor',
};

const AGENT_ROLE_EN: Record<string, string> = {
  'الاستقبال والتسجيل الذكي': 'Smart Reception & Enrollment',
  'التوجيه المهني وبناء الخطط': 'Career Guidance & Study Planning',
  'مساعد أكاديمي متخصص': 'Specialized Academic Assistant',
};

const AGENT_DESC_EN: Record<string, string> = {
  'يرد على استفسارات المتدربين حول الدورات والشُعب والمقاعد المتاحة ويرفع طلبات التسجيل الرسمية للإدارة.':
    'Answers trainee inquiries on courses, sections, and seat availability, and submits official enrollment requests for approval.',
  'يساعد المتدربين والإدارة في ترشيح المسارات التدريبية الأنسب ومراجعة تقدم الالتزام والواجبات.':
    'Helps trainees and staff recommend the best training tracks and review attendance and assignment progress.',
};

export function localizeAgentName(name: string | undefined, lang: AppLanguage): string {
  if (!name) return lang === 'en' ? 'Acadex Assistant' : 'المساعد الأكاديمي';
  if (lang !== 'en') return name;
  return AGENT_NAME_EN[name.trim()] || toLatinDigits(name);
}

export function localizeAgentRole(roleTitle: string | undefined, lang: AppLanguage): string {
  if (!roleTitle) return lang === 'en' ? 'Academic Assistant' : 'مساعد أكاديمي';
  if (lang !== 'en') return roleTitle;
  return AGENT_ROLE_EN[roleTitle.trim()] || toLatinDigits(roleTitle);
}

export function localizeAgentDesc(desc: string | undefined, lang: AppLanguage): string {
  if (!desc) return '';
  if (lang !== 'en') return desc;
  return AGENT_DESC_EN[desc.trim()] || toLatinDigits(desc);
}

const DAY_EN: Record<string, string> = {
  الأحد: 'Sun',
  الاثنين: 'Mon',
  الإثنين: 'Mon',
  الثلاثاء: 'Tue',
  الأربعاء: 'Wed',
  الخميس: 'Thu',
  الجمعة: 'Fri',
  السبت: 'Sat',
};

export function localizeDayLabel(
  dateIso: string | undefined,
  rawLabel: string,
  lang: AppLanguage,
): string {
  if (lang !== 'en') return rawLabel;
  if (dateIso) {
    const parsed = parseDateSafe(`${dateIso}T12:00:00`);
    if (parsed) {
      return toLatinDigits(
        new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(parsed),
      );
    }
  }
  return DAY_EN[rawLabel.trim()] || toLatinDigits(rawLabel);
}

export function localizeSystemHealthLabel(
  status: 'healthy' | 'warning' | 'degraded',
  rawLabel: string,
  lang: AppLanguage,
): string {
  if (lang !== 'en') return rawLabel;
  if (status === 'healthy') return 'Healthy & Operational';
  if (status === 'warning') return 'AI Key Required';
  return 'Recent Errors Detected';
}

export function localizeStorageStatus(raw: string, lang: AppLanguage): string {
  if (lang !== 'en') return raw;
  if (raw.includes('متصل')) return 'Connected & Persistent (.data)';
  return toLatinDigits(raw);
}

export function localizeWelcomeMessage(content: string, lang: AppLanguage): string {
  if (lang !== 'en') return content;
  if (
    content.trim() ===
    'أهلاً، أنا Acadex، مساعدك الأكاديمي الذكي، هنا لأجعل رحلتك الجامعية أسهل وأكثر تنظيماً.'
  ) {
    return "Hello, I'm Acadex, your smart academic assistant—here to make your academic journey smoother and better organized.";
  }
  return toLatinDigits(content);
}

export function localizeNotification(
  notif: AdminNotification,
  lang: AppLanguage,
): { title: string; message: string } {
  if (lang !== 'en') return { title: notif.title, message: notif.message };
  if (notif.id === 'sys-missing-gemini-key') {
    return {
      title: 'AI API Key Not Configured',
      message:
        'GEMINI_API_KEY is currently missing; AI agent replies may remain unavailable until configured.',
    };
  }
  if (notif.id.startsWith('pending-approvals-')) {
    const countMatch = notif.title.match(/\((\d+)\)/);
    const count = countMatch ? countMatch[1] : '';
    return {
      title: `Enrollment Requests Pending Review (${count})`,
      message: `There ${count === '1' ? 'is 1 pending enrollment request' : `are ${count} pending enrollment requests`} awaiting admin approval or rejection.`,
    };
  }
  if (notif.id.startsWith('low-seats-')) {
    const codeMatch = notif.title.match(/—\s*([A-Z0-9-]+)$/);
    const code = codeMatch ? codeMatch[1] : '';
    const msgMatch = notif.message.match(/الشعبة\s+"([^"]+)"\s+متبقٍ فيها\s+(\d+)\s+مقاعد فقط من أصل\s+(\d+)/);
    return {
      title: `Low Seats Remaining — ${code}`,
      message: msgMatch
        ? `Section "${localizeSectionName(msgMatch[1], 'en')}" has only ${msgMatch[2]} seats left out of ${msgMatch[3]}.`
        : toLatinDigits(notif.message),
    };
  }
  if (notif.id.startsWith('paused-agents-')) {
    const countMatch = notif.title.match(/\((\d+)\)/);
    const count = countMatch ? countMatch[1] : '';
    return {
      title: `Paused AI Agents (${count})`,
      message: toLatinDigits(
        notif.message.replace(/^الوكلاء المتوقفون حالياً:\s*/, 'Currently paused agents: '),
      ),
    };
  }
  const localizedLog = localizeActivityLog(
    {
      id: notif.id,
      type: 'user',
      title: notif.title,
      description: notif.message,
      actor: '',
      severity: 'info',
      createdAt: notif.createdAt,
    },
    'en',
  );
  return { title: localizedLog.title, message: localizedLog.description };
}

export function localizeActivityLog(
  log: ActivityLogEntry,
  lang: AppLanguage,
): { title: string; description: string } {
  if (lang !== 'en') return { title: log.title, description: log.description };

  const title = log.title.trim();
  const desc = log.description.trim();

  if (title === 'تسجيل دخول إلى المنصة') {
    const m = desc.match(/^سجّل\s+(.+?)\s+\((مسؤول|متدرب)\)\s+دخوله\.$/);
    return {
      title: 'Platform Sign-In',
      description: m
        ? `${localizeStudentLabel(m[1], 'en')} (${m[2] === 'مسؤول' ? 'Admin' : 'Trainee'}) signed in.`
        : toLatinDigits(desc),
    };
  }
  if (title === 'تحديث كلمة مرور حساب') {
    const m = desc.match(/^تمت إعادة تعيين كلمة المرور للحساب\s+(.+)\.$/);
    return {
      title: 'Account Password Updated',
      description: m ? `Password reset completed for account ${m[1]}.` : toLatinDigits(desc),
    };
  }
  if (title === 'تعديل إعدادات المنصة') {
    return {
      title: 'Platform Settings Updated',
      description: 'Updated academy settings and configuration.',
    };
  }
  if (title === 'إعادة ضبط قاعدة البيانات الأكاديمية') {
    return {
      title: 'Academic Database Reset',
      description: 'Restored the 8 default courses, sections, and seed data.',
    };
  }
  if (title === 'محادثة جديدة مع الوكيل الذكي') {
    const m = desc.match(/^بدأ\s+(.+?)\s+محادثة جديدة مع\s+(.+)\.$/);
    return {
      title: 'New AI Agent Conversation',
      description: m
        ? `${m[1]} started a new chat with ${localizeAgentName(m[2], 'en')}.`
        : toLatinDigits(desc),
    };
  }
  if (title.startsWith('إضافة دورة/شعبة')) {
    return {
      title: toLatinDigits(title.replace('إضافة دورة/شعبة', 'Added Course/Section')),
      description: toLatinDigits(desc),
    };
  }
  if (title.startsWith('حذف الدورة ')) {
    const code = title.replace('حذف الدورة ', '');
    return {
      title: `Deleted Course ${code}`,
      description: `Deleted course ${code} and all associated sections.`,
    };
  }
  if (title.startsWith('حذف الشعبة #')) {
    const id = title.replace('حذف الشعبة #', '');
    return {
      title: `Deleted Section #${id}`,
      description: toLatinDigits(desc.replace(/^تم حذف الشعبة\s+/, 'Removed section ')),
    };
  }
  if (title.startsWith('تحديث سجل المتدرب ')) {
    const code = title.replace('تحديث سجل المتدرب ', '');
    return {
      title: `Updated Trainee Record ${code}`,
      description: `Updated academic data for trainee ${code}.`,
    };
  }
  if (title.startsWith('رفض طلب التسجيل #')) {
    const id = title.replace('رفض طلب التسجيل #', '');
    return {
      title: `Rejected Enrollment Request #${id}`,
      description: toLatinDigits(desc.replace(/^تم رفض طلب المتدرب\s+/, 'Rejected request for trainee ')),
    };
  }
  if (title.startsWith('تسجيل مستخدم جديد')) {
    return {
      title: toLatinDigits(title.replace('تسجيل مستخدم جديد', 'New User Created')),
      description: toLatinDigits(desc),
    };
  }
  if (title.startsWith('تحديث بيانات المستخدم ')) {
    return {
      title: title.replace('تحديث بيانات المستخدم ', 'Updated User '),
      description: toLatinDigits(
        desc
          .replace('الحالة:', 'Status:')
          .replace('نشط', 'Active')
          .replace('معطل', 'Disabled')
          .replace('الدور:', 'Role:')
          .replace('مسؤول', 'Admin')
          .replace('متدرب', 'Trainee'),
      ),
    };
  }
  if (title.startsWith('حذف المستخدم ')) {
    return {
      title: title.replace('حذف المستخدم ', 'Deleted User '),
      description: toLatinDigits(desc),
    };
  }
  if (title.startsWith('إنشاء وكيل ذكي')) {
    return {
      title: title.replace('إنشاء وكيل ذكي', 'Created AI Agent'),
      description: toLatinDigits(desc),
    };
  }
  if (title.startsWith('تحديث الوكيل الذكي')) {
    return {
      title: title.replace('تحديث الوكيل الذكي', 'Updated AI Agent'),
      description: toLatinDigits(
        desc
          .replace('الحالة:', 'Status:')
          .replace('نشط', 'Active')
          .replace('متوقف', 'Paused')
          .replace('النموذج:', 'Model:'),
      ),
    };
  }
  if (title.startsWith('حذف الوكيل الذكي')) {
    return {
      title: title.replace('حذف الوكيل الذكي', 'Deleted AI Agent'),
      description: toLatinDigits(desc),
    };
  }
  if (title.startsWith('مسح سجل محادثة')) {
    return {
      title: title.replace('مسح سجل محادثة', 'Cleared Conversation'),
      description: toLatinDigits(desc),
    };
  }

  return { title: toLatinDigits(title), description: toLatinDigits(desc) };
}

export function localizeReceiptStatus(
  enrollment: Enrollment,
  lang: AppLanguage,
): string {
  const raw = enrollment.receipt_status;
  if (lang !== 'en') return raw || 'ايصال رسمي معتمد';
  if (!raw || raw.trim() === 'ايصال رسمي معتمد' || raw.trim() === 'إيصال رسمي معتمد') {
    return 'Official Verified Receipt';
  }
  return toLatinDigits(raw);
}

export function localizeServerMessage(msg: string | undefined, lang: AppLanguage): string {
  if (!msg) return '';
  if (lang !== 'en') return msg;
  const trimmed = msg.trim();
  const exactMap: Record<string, string> = {
    'تعذر الاتصال بالخادم.': 'Unable to reach the server.',
    'تعذر الاتصال بالخادم حالياً.': 'Unable to connect to the server right now.',
    'تعذر تحميل بيانات الأكاديمية من الخادم.': 'Unable to load academy data from the server.',
    'تمت إضافة الدورة والشعبة بنجاح.': 'Course and section added successfully.',
    'تم تحديث بيانات المتدرب.': 'Trainee record updated successfully.',
    'تم رفض الطلب وحفظ القرار.': 'Request rejected and decision saved.',
    'تم إعادة بناء قاعدة البيانات وإضافة المواد الثمانية.': 'Database reset with the 8 default courses.',
    'بيانات الدخول غير صحيحة.': 'Invalid login credentials.',
    'تم تعطيل هذا الحساب من قبل المسؤول.': 'This account has been disabled by an administrator.',
    'انتهت جلسة الدخول. يرجى تسجيل الدخول مرة أخرى.': 'Session expired. Please sign in again.',
    'غير مصرح لك بالوصول إلى صلاحيات المسؤول.': 'You do not have administrator access.',
    'تم تحديث كلمة المرور بنجاح.': 'Password updated successfully.',
    'الكود غير صحيح أو كلمة المرور قصيرة.': 'Invalid verification code or password is too short.',
    'لم يتم العثور على حساب مرتبط بهذا البريد.': 'No account found with this email address.',
    'لا توجد مقاعد شاغرة متبقية في هذه الشعبة.': 'No available seats remaining in this section.',
    'تم إرسال طلب التسجيل إلى الإدارة بنجاح.': 'Enrollment request submitted to administration.',
    'تم إغلاق هذا الجلسة.': 'Session closed.',
  };
  if (exactMap[trimmed]) return exactMap[trimmed];
  if (trimmed.startsWith('تم حفظ وإرسال طلب التسجيل #')) {
    const m = trimmed.match(/#(\d+)/);
    return `Enrollment request #${m ? m[1] : ''} saved and sent to administration.`;
  }
  if (trimmed.startsWith('تم حذف الدورة ')) {
    const code = trimmed.replace('تم حذف الدورة ', '').replace(' بنجاح.', '');
    return `Course ${code} deleted successfully.`;
  }
  if (trimmed.startsWith('تم حذف الشعبة #')) {
    const id = trimmed.replace('تم حذف الشعبة #', '').replace(' بنجاح.', '');
    return `Section #${id} deleted successfully.`;
  }
  if (trimmed.startsWith('تم حذف الطلب #')) {
    const id = trimmed.replace('تم حذف الطلب #', '').replace('.', '');
    return `Request #${id} deleted.`;
  }
  if (trimmed.startsWith('تم حذف التسجيل #')) {
    const id = trimmed.replace('تم حذف التسجيل #', '').replace(' بنجاح.', '');
    return `Enrollment #${id} removed successfully.`;
  }
  if (trimmed.startsWith('تم تحديث الإيصال والتسجيل #')) {
    const id = trimmed.replace('تم تحديث الإيصال والتسجيل #', '').replace(' بنجاح.', '');
    return `Receipt & enrollment #${id} updated successfully.`;
  }
  if (trimmed.startsWith('تم إنشاء المستخدم ')) {
    const u = trimmed.replace('تم إنشاء المستخدم ', '').replace(' بنجاح.', '');
    return `User ${u} created successfully.`;
  }
  if (trimmed.startsWith('تم تحديث بيانات ')) {
    const u = trimmed.replace('تم تحديث بيانات ', '').replace('.', '');
    return `Updated account ${u}.`;
  }
  if (trimmed.startsWith('تم حذف الحساب ')) {
    const u = trimmed.replace('تم حذف الحساب ', '').replace(' بنجاح.', '');
    return `Account ${u} deleted successfully.`;
  }
  if (trimmed.startsWith('تم إنشاء الوكيل ')) {
    return toLatinDigits(trimmed.replace('تم إنشاء الوكيل ', 'Created AI agent ').replace(' بنجاح.', '.'));
  }
  if (trimmed.startsWith('تم تحديث بيانات الوكيل ')) {
    return toLatinDigits(trimmed.replace('تم تحديث بيانات الوكيل ', 'Updated AI agent '));
  }
  if (trimmed.startsWith('تم حذف الوكيل ')) {
    return toLatinDigits(trimmed.replace('تم حذف الوكيل ', 'Deleted AI agent '));
  }
  if (trimmed.startsWith('تم مسح محادثة ')) {
    const u = trimmed.replace('تم مسح محادثة ', '').replace(' بنجاح.', '');
    return `Cleared conversation history for ${u}.`;
  }
  return toLatinDigits(trimmed);
}
