import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  LogOut,
  MessageSquare,
  Settings,
  Timer,
  TrendingUp,
  User,
} from 'lucide-react';
import type { AppLanguage, AppStatePayload, MenuLabels, UserSession } from './types';
import { AuthScreen } from './components/AuthScreen';
import { OverviewHub } from './components/OverviewHub';
import type { AppTabId } from './components/OverviewHub';
import { ChatTab } from './components/ChatTab';
import { CoursesTab } from './components/CoursesTab';
import { PlanTab } from './components/PlanTab';
import { StudyHubTab } from './components/StudyHubTab';
import { CourseSavingsTab } from './components/CourseSavingsTab';
import { PreferencesModal } from './components/PreferencesModal';
import { ApprovalsTab, SettingsTab, StudentsTab } from './components/AdminTabs';
import { AdminWorkspace } from './components/admin/AdminWorkspace';
import { localizeServerMessage } from './utils/i18n';

const SESSION_STORAGE_KEY = 'acadex_user_session_v1';
const THEME_STORAGE_KEY = 'acadex_theme_v1';
const LANG_STORAGE_KEY = 'acadex_lang_v1';

function readStoredLang(): AppLanguage {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    return raw === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

function readStoredTheme(): boolean {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light') return false;
    if (raw === 'dark') return true;
    return true;
  } catch {
    return true;
  }
}

function readStoredSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (parsed && parsed.username && (parsed.role === 'admin' || parsed.role === 'student')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => readStoredTheme());
  const [lang, setLang] = useState<AppLanguage>(() => readStoredLang());
  const [user, setUser] = useState<UserSession | null>(() => readStoredSession());
  const [selectedGov, setSelectedGov] = useState('عمّان');
  const [studyMode, setStudyMode] = useState('مسائي');
  const [needCertificate, setNeedCertificate] = useState(true);
  const [needInstallment, setNeedInstallment] = useState(false);
  const [hasLaptop, setHasLaptop] = useState(true);
  const [coursesViewMode, setCoursesViewMode] = useState<'grid' | 'table' | 'chart'>('grid');
  const [coursesSavedOnly, setCoursesSavedOnly] = useState(false);

  const [appState, setAppState] = useState<AppStatePayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTabId>('hub');
  const [tabHistory, setTabHistory] = useState<AppTabId[]>([]);
  const [selectedStudentCode, setSelectedStudentCode] = useState('STU-101');

  const navigateTab = useCallback(
    (nextTab: AppTabId) => {
      if (nextTab !== activeTab) {
        setTabHistory((prev) => [...prev.slice(-19), activeTab]);
        setActiveTab(nextTab);
      }
    },
    [activeTab],
  );

  const handleGoBackTab = useCallback(() => {
    if (tabHistory.length > 0) {
      const previous = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      setActiveTab(previous);
      return;
    }
    if (activeTab !== 'hub') {
      setActiveTab('hub');
    }
  }, [tabHistory, activeTab]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('acadex-main');
  const [sendingChat, setSendingChat] = useState(false);
  const [sidebarNotice, setSidebarNotice] = useState('');
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [hideTopBarOnScroll, setHideTopBarOnScroll] = useState(false);
  const dockHideTimerRef = useRef<number | null>(null);
  const lastScrollYRef = useRef(0);

  const openDock = useCallback(() => {
    if (dockHideTimerRef.current !== null) {
      window.clearTimeout(dockHideTimerRef.current);
      dockHideTimerRef.current = null;
    }
    setDockOpen(true);
  }, []);

  const scheduleCloseDock = useCallback(() => {
    if (dockHideTimerRef.current !== null) {
      window.clearTimeout(dockHideTimerRef.current);
    }
    dockHideTimerRef.current = window.setTimeout(() => {
      setDockOpen(false);
      dockHideTimerRef.current = null;
    }, 200);
  }, []);

  useEffect(() => {
    return () => {
      if (dockHideTimerRef.current !== null) {
        window.clearTimeout(dockHideTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY || document.documentElement.scrollTop || 0;
    const handleScroll = () => {
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      if (currentY <= 24) {
        setHideTopBarOnScroll(false);
        lastScrollYRef.current = currentY;
        return;
      }
      const delta = currentY - lastScrollYRef.current;
      if (Math.abs(delta) < 6) return;
      setHideTopBarOnScroll(delta > 0);
      lastScrollYRef.current = currentY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setHideTopBarOnScroll(false);
  }, [activeTab]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title =
      lang === 'en'
        ? 'acadex | Training Academy Courses Platform'
        : 'acadex | منصة الأكاديمية التدريبية للدورات';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  const handleToggleLang = useCallback(() => {
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const fetchState = useCallback(async (session: UserSession, gov: string): Promise<boolean> => {
    try {
      const params = new URLSearchParams({
        username: session.username,
        role: session.role,
        gov,
      });
      const res = await fetch(`/api/state?${params.toString()}`);
      if (res.ok) {
        const data: AppStatePayload = await res.json();
        setAppState(data);
        if (Array.isArray(data.agents) && data.agents.length > 0) {
          setSelectedAgentId((prev) =>
            data.agents!.some((a) => a.id === prev)
              ? prev
              : data.agents!.find((a) => a.isDefault)?.id || data.agents![0].id,
          );
        }
        setLoadError(null);
        return true;
      }
      setLoadError('تعذر تحميل بيانات الأكاديمية من الخادم.');
      return false;
    } catch {
      setLoadError('تعذر الاتصال بالخادم حالياً.');
      return false;
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchState(user, selectedGov);
    }
  }, [user, selectedGov, activeTab, fetchState]);

  useEffect(() => {
    if (!user) return;
    if (activeTab !== 'approvals' && activeTab !== 'plan' && activeTab !== 'hub' && activeTab !== 'savings') return;
    const timer = window.setInterval(() => {
      fetchState(user, selectedGov);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [user, selectedGov, activeTab, fetchState]);

  useEffect(() => {
    if (!user) return;
    let clearedOnExit = false;

    const clearOnExit = () => {
      if (clearedOnExit) return;
      clearedOnExit = true;
      const body = JSON.stringify({
        username: user.username,
        role: user.role,
        gov: selectedGov,
      });
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([body], { type: 'application/json' });
        if (navigator.sendBeacon('/api/chat/clear', blob)) {
          return;
        }
      }
      void fetch('/api/chat/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    };

    const handlePageShow = () => {
      clearedOnExit = false;
    };

    window.addEventListener('pagehide', clearOnExit);
    window.addEventListener('beforeunload', clearOnExit);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pagehide', clearOnExit);
      window.removeEventListener('beforeunload', clearOnExit);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [user, selectedGov]);

  const updateSession = useCallback((nextUser: UserSession | null, persist = true) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        if (persist) {
          localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } else {
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  if (!user) {
    return (
      <AuthScreen
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        lang={lang}
        onToggleLang={handleToggleLang}
        onLoginSuccess={(loggedInUser, rememberMe = true) => {
          setLoadError(null);
          updateSession(loggedInUser, rememberMe);
          setActiveTab('hub');
        }}
      />
    );
  }

  if (!appState) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#E2EEFF] dark:bg-[#0B286E] text-slate-700 dark:text-slate-200 text-sm p-4 text-center">
        <span>
          {loadError
            ? localizeServerMessage(loadError, lang)
            : lang === 'en'
            ? 'Loading academy data...'
            : 'جاري تحميل بيانات الأكاديمية...'}
        </span>
        {loadError && (
          <button
            type="button"
            onClick={() => fetchState(user, selectedGov)}
            className="min-h-[38px] px-5 py-1.5 rounded-full bg-[#EEF5FF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-bold transition-all cursor-pointer"
          >
            {lang === 'en' ? 'Retry' : 'إعادة المحاولة'}
          </button>
        )}
      </div>
    );
  }

  const isAdmin = user.role === 'admin';
  const { courses, sections, students, approvals, enrollments, savedCourses = [], settings, chatMessages } = appState;
  const totalAvailableSeats = sections.reduce((sum, s) => sum + Number(s.available_seats || 0), 0);
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'PENDING').length;

  const handleSendMessage = async (text: string) => {
    setSendingChat(true);
    const extraPrefs: string[] = [];
    if (needCertificate) extraPrefs.push('شهادة إتمام معتمدة');
    if (needInstallment) extraPrefs.push('تقسيط رسوم الدورة');
    if (hasLaptop) extraPrefs.push('لابتوب متوفر');
    const prefsText = extraPrefs.length > 0 ? extraPrefs.join('، ') : 'لا يوجد';

    setAppState((prev) =>
      prev
        ? {
            ...prev,
            chatMessages: [
              ...prev.chatMessages,
              { role: 'user', content: text, logs: [] },
              { role: 'assistant', content: '', logs: [] },
            ],
          }
        : prev,
    );

    let toolUsed = false;

    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.username,
          role: user.role,
          gov: selectedGov,
          studyMode,
          prefsText,
          message: text,
          agentId: selectedAgentId,
        }),
      });

      if (!res.ok || !res.body) {
        const synced = await fetchState(user, selectedGov);
        if (!synced) {
          setAppState((prev) => {
            if (!prev || prev.chatMessages.length === 0) return prev;
            const updated = [...prev.chatMessages];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant' && !last.content) {
              updated[updated.length - 1] = {
                ...last,
                content:
                  lang === 'en'
                    ? 'Unable to get a response from the server. Please try again.'
                    : 'تعذر الحصول على رد من الخادم. يرجى المحاولة مرة أخرى.',
              };
            }
            return { ...prev, chatMessages: updated };
          });
        }
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6)) as {
              type?: string;
              text?: string;
              chatMessages?: AppStatePayload['chatMessages'];
              toolUsed?: boolean;
            };
            if (payload.type === 'delta' && payload.text) {
              const delta = payload.text;
              setAppState((prev) => {
                if (!prev || prev.chatMessages.length === 0) return prev;
                const updated = [...prev.chatMessages];
                const lastIdx = updated.length - 1;
                const last = updated[lastIdx];
                if (last && last.role === 'assistant') {
                  updated[lastIdx] = { ...last, content: last.content + delta };
                }
                return { ...prev, chatMessages: updated };
              });
            } else if (payload.type === 'done') {
              toolUsed = Boolean(payload.toolUsed);
              if (Array.isArray(payload.chatMessages)) {
                setAppState((prev) =>
                  prev ? { ...prev, chatMessages: payload.chatMessages! } : prev,
                );
              }
            }
          } catch {
            // Ignore malformed partial SSE chunk
          }
        }
      }

      if (toolUsed) {
        await fetchState(user, selectedGov);
      }
    } catch {
      const synced = await fetchState(user, selectedGov);
      if (!synced) {
        setAppState((prev) => {
          if (!prev || prev.chatMessages.length === 0) return prev;
          const updated = [...prev.chatMessages];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant' && !last.content) {
            updated[updated.length - 1] = {
              ...last,
              content:
                lang === 'en'
                  ? 'Connection interrupted while receiving the reply. Please try again.'
                  : 'انقطع الاتصال أثناء استقبال الرد. يرجى المحاولة مرة أخرى.',
            };
          }
          return { ...prev, chatMessages: updated };
        });
      }
    } finally {
      setSendingChat(false);
    }
  };

  const handleClearChat = async () => {
    try {
      await fetch('/api/chat/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user.username, role: user.role, gov: selectedGov }),
      });
      await fetchState(user, selectedGov);
    } catch {
      // Ignore network errors
    }
  };

  const handleAddCourse = async (payload: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleUpdateStudent = async (code: string, payload: Record<string, unknown>) => {
    try {
      const res = await fetch(`/api/students/${encodeURIComponent(code)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleSubmitApproval = async (payload: {
    student_code: string;
    section_id: number;
    note?: string;
  }) => {
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, submitted_by: user.username }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleApprove = async (id: number) => {
    try {
      const res = await fetch(`/api/approvals/${id}/approve`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleReject = async (id: number) => {
    try {
      const res = await fetch(`/api/approvals/${id}/reject`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleSaveSettings = async (payload: { academy_policy: string; menu_labels: MenuLabels }) => {
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      await fetchState(user, selectedGov);
    } catch {
      // Ignore network errors
    }
  };

  const handleUpdateAcademyName = async (name: string) => {
    if (!name.trim()) return;
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ academy_name: name.trim() }),
      });
      await fetchState(user, selectedGov);
    } catch {
      // Ignore network errors
    }
  };

  const handleResetDb = async () => {
    try {
      const res = await fetch('/api/admin/reset-db', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSidebarNotice(data.message);
        await fetchState(user, selectedGov);
        setTimeout(() => setSidebarNotice(''), 3500);
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleToggleSaveCourse = async (courseCode: string) => {
    const cleanCode = courseCode.trim().toUpperCase();
    const isSaved = savedCourses.includes(cleanCode);
    try {
      const res = isSaved
        ? await fetch(`/api/saved-courses/${encodeURIComponent(cleanCode)}?username=${encodeURIComponent(user.username)}`, {
            method: 'DELETE',
          })
        : await fetch('/api/saved-courses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user.username, course_code: cleanCode }),
          });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.savedCourses)) {
        setAppState((prev) => (prev ? { ...prev, savedCourses: data.savedCourses } : prev));
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleDeleteCourse = async (courseCode: string) => {
    try {
      const res = await fetch(`/api/courses/${encodeURIComponent(courseCode)}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteSection = async (sectionId: number) => {
    try {
      const res = await fetch(`/api/sections/${sectionId}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteApproval = async (id: number) => {
    try {
      const res = await fetch(`/api/approvals/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteEnrollment = async (id: number) => {
    try {
      const res = await fetch(`/api/enrollments/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleUpdateEnrollment = async (id: number, payload: Record<string, unknown>) => {
    try {
      const res = await fetch(`/api/enrollments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleLogout = () => {
    const outgoingUser = user;
    updateSession(null);
    setAppState(null);
    void fetch('/api/auth/logout', { method: 'POST', keepalive: true }).catch(() => {});
    if (outgoingUser) {
      void fetch('/api/chat/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: outgoingUser.username,
          role: outgoingUser.role,
          gov: selectedGov,
        }),
        keepalive: true,
      }).catch(() => {});
    }
  };

  const isEn = lang === 'en';

  const topNavLinks: Array<{ id: AppTabId; label: string }> = isAdmin
    ? [
        { id: 'hub', label: isEn ? 'Home' : 'الرئيسية' },
        { id: 'chat', label: isEn ? 'Assistant' : 'المساعد' },
        { id: 'courses', label: isEn ? 'Courses' : 'الدورات' },
        { id: 'approvals', label: isEn ? 'Approvals' : 'الموافقات' },
        { id: 'students', label: isEn ? 'Students' : 'الطلاب' },
        { id: 'savings', label: isEn ? 'Revenue' : 'حساب الإيرادات' },
      ]
    : [
        { id: 'hub', label: isEn ? 'Home' : 'الرئيسية' },
        { id: 'chat', label: isEn ? 'Assistant' : 'المساعد' },
        { id: 'courses', label: isEn ? 'Courses' : 'الدورات' },
        { id: 'plan', label: isEn ? 'My Courses' : 'دوراتي' },
        { id: 'study', label: isEn ? 'Study' : 'الدراسة' },
      ];

  const dockItems: Array<{ id: AppTabId; label: string; icon: React.ReactNode }> = isAdmin
    ? [
        { id: 'courses', label: isEn ? 'Courses' : 'الدورات', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'chat', label: isEn ? 'Assistant' : 'المساعد', icon: <MessageSquare className="w-4 h-4" /> },
        { id: 'approvals', label: isEn ? 'Approvals' : 'الموافقات', icon: <ClipboardList className="w-4 h-4" /> },
        { id: 'hub', label: isEn ? 'Account' : 'حسابي', icon: <User className="w-4 h-4" /> },
        { id: 'savings', label: isEn ? 'Revenue' : 'حساب الإيرادات', icon: <TrendingUp className="w-4 h-4" /> },
      ]
    : [
        { id: 'courses', label: isEn ? 'Courses' : 'الدورات', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'chat', label: isEn ? 'Assistant' : 'المساعد', icon: <MessageSquare className="w-4 h-4" /> },
        { id: 'study', label: isEn ? 'Study Hub' : 'الدراسة والملخصات', icon: <Timer className="w-4 h-4" /> },
        { id: 'plan', label: isEn ? 'My Courses' : 'دوراتي', icon: <ClipboardList className="w-4 h-4" /> },
        { id: 'hub', label: isEn ? 'Account' : 'حسابي', icon: <User className="w-4 h-4" /> },
      ];

  if (isAdmin) {
    return (
      <>
        <AdminWorkspace
          user={user}
          appState={appState}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          lang={lang}
          onToggleLang={handleToggleLang}
          onOpenPreferences={() => setPreferencesOpen(true)}
          onLogout={handleLogout}
          onRequireReauth={() => {
            updateSession(null);
            setAppState(null);
          }}
          onRefreshAppState={() => fetchState(user, selectedGov)}
          selectedStudentCode={selectedStudentCode}
          onChangeStudentCode={setSelectedStudentCode}
          coursesViewMode={coursesViewMode}
          coursesSavedOnly={coursesSavedOnly}
          onResetSavedOnly={() => setCoursesSavedOnly(false)}
          onToggleSaveCourse={handleToggleSaveCourse}
          onAddCourse={handleAddCourse}
          onDeleteSection={handleDeleteSection}
          onUpdateStudent={handleUpdateStudent}
          onSubmitApproval={handleSubmitApproval}
          onApprove={handleApprove}
          onReject={handleReject}
          onDeleteApproval={handleDeleteApproval}
          onDeleteEnrollment={handleDeleteEnrollment}
          onUpdateEnrollment={handleUpdateEnrollment}
          onSaveSettings={handleSaveSettings}
          onUpdateAcademyName={handleUpdateAcademyName}
          onResetDb={handleResetDb}
          selectedAgentId={selectedAgentId}
          onSelectAgentId={setSelectedAgentId}
          onSendMessage={handleSendMessage}
          onClearChat={handleClearChat}
          sendingChat={sendingChat}
        />
        <PreferencesModal
          open={preferencesOpen}
          onClose={() => setPreferencesOpen(false)}
          user={user}
          onSwitchUser={(nextUser) => {
            updateSession(nextUser, true);
            setActiveTab('hub');
            setPreferencesOpen(false);
          }}
          onLogout={() => {
            setPreferencesOpen(false);
            handleLogout();
          }}
          isAdmin={isAdmin}
          settings={settings}
          selectedGov={selectedGov}
          onChangeGov={setSelectedGov}
          studyMode={studyMode}
          onChangeStudyMode={setStudyMode}
          needCertificate={needCertificate}
          onToggleCertificate={setNeedCertificate}
          needInstallment={needInstallment}
          onToggleInstallment={setNeedInstallment}
          hasLaptop={hasLaptop}
          onToggleLaptop={setHasLaptop}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          lang={lang}
          onToggleLang={handleToggleLang}
          coursesViewMode={coursesViewMode}
          onChangeCoursesViewMode={setCoursesViewMode}
          coursesSavedOnly={coursesSavedOnly}
          onToggleCoursesSavedOnly={() => setCoursesSavedOnly((prev) => !prev)}
          savedCoursesCount={savedCourses.length}
          onUpdateAcademyName={handleUpdateAcademyName}
          onResetDb={handleResetDb}
          sidebarNotice={sidebarNotice}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#DCEBFF] via-[#E8F2FF] to-[#D2E5FF] dark:bg-[radial-gradient(circle_at_top,#1B54D1_0%,#103896_48%,#0B286E_100%)] text-slate-900 dark:text-slate-100 pb-20">
      {/* Floating Glassmorphism Top Navigation Bar (hidden only when scrolling down) */}
      <header
        className={`sticky top-3 z-30 mx-auto mt-3 w-[calc(100%-2rem)] max-w-5xl h-12 px-4 sm:px-6 rounded-2xl border border-blue-400/25 bg-[#051842]/92 backdrop-blur-xl shadow-[0_12px_36px_-10px_rgba(11,75,214,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center justify-between gap-4 transition-all duration-300 ease-out ${
          hideTopBarOnScroll
            ? '-translate-y-20 opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleGoBackTab}
            disabled={tabHistory.length === 0 && activeTab === 'hub'}
            aria-label={isEn ? 'Go back' : 'تراجع للخلف'}
            title={isEn ? 'Go back' : 'تراجع للخلف'}
            className="w-7 h-7 rounded-lg bg-[#EEF5FF]/15 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border hover:border-blue-400/35 disabled:opacity-35 disabled:pointer-events-none text-blue-100 hover:text-white flex items-center justify-center transition-all cursor-pointer disabled:cursor-default shrink-0"
          >
            <ArrowRight className={`w-3.5 h-3.5 ${isEn ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => navigateTab('hub')}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 ring-1 ring-blue-300/35">
              <img
                src="/assets/aistudio/image_42eef3d5.png"
                alt="Acadex"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.24]"
              />
            </div>
            <span className="text-sm font-bold tracking-wide text-white whitespace-nowrap shrink-0">
              <span className="text-[#4DA3FF]">Aca</span>dex
            </span>
          </button>
        </div>

        <nav className="hidden sm:flex flex-1 items-center justify-center gap-5 md:gap-7 lg:gap-10 h-full overflow-x-auto">
          {topNavLinks.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateTab(tab.id)}
                className={`relative h-full px-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer flex items-center ${
                  active
                    ? 'text-[#60A5FA] font-semibold'
                    : 'text-blue-100/75 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#3B82F6] shadow-[0_0_12px_2px_rgba(59,130,246,0.9)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPreferencesOpen(true)}
            aria-label={isEn ? 'Settings' : 'الإعدادات'}
            title={isEn ? 'Settings' : 'الإعدادات'}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shrink-0 cursor-pointer ${
              preferencesOpen
                ? 'bg-[#EEF5FF] text-[#062266] border border-blue-300/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white shadow-sm'
                : 'bg-white/10 text-blue-100 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border hover:border-blue-400/35 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'hub' && (
          <OverviewHub
            isAdmin={isAdmin}
            lang={lang}
            courses={courses}
            savedCourses={savedCourses}
            onToggleSaveCourse={handleToggleSaveCourse}
            onDeleteCourse={isAdmin ? handleDeleteCourse : undefined}
            counts={{
              courses: courses.length,
              sections: sections.length,
              availableSeats: totalAvailableSeats,
              pendingApprovals: pendingApprovalsCount,
              enrollments: enrollments.length,
              students: students.length,
            }}
            onNavigate={navigateTab}
          />
        )}

        {activeTab === 'chat' && (
          <ChatTab
            isAdmin={isAdmin}
            messages={chatMessages}
            onSendMessage={handleSendMessage}
            onClearChat={handleClearChat}
            sending={sendingChat}
            agents={appState.agents || []}
            selectedAgentId={selectedAgentId}
            onSelectAgentId={setSelectedAgentId}
            lang={lang}
          />
        )}

        {activeTab === 'courses' && (
          <CoursesTab
            sections={sections}
            students={students}
            approvals={approvals}
            enrollments={enrollments}
            savedCourses={savedCourses}
            onToggleSaveCourse={handleToggleSaveCourse}
            viewMode={coursesViewMode}
            savedOnly={coursesSavedOnly}
            onResetSavedOnly={() => setCoursesSavedOnly(false)}
            selectedStudentCode={selectedStudentCode}
            onChangeStudentCode={setSelectedStudentCode}
            isAdmin={isAdmin}
            lang={lang}
            onAddCourse={handleAddCourse}
            onDeleteSection={isAdmin ? handleDeleteSection : undefined}
            onSubmitApproval={handleSubmitApproval}
            onNavigate={navigateTab}
          />
        )}

        {activeTab === 'plan' && (
          <PlanTab
            courses={courses}
            savedCourses={savedCourses}
            onToggleSaveCourse={handleToggleSaveCourse}
            students={students}
            sections={sections}
            approvals={approvals}
            enrollments={enrollments}
            selectedStudentCode={selectedStudentCode}
            onChangeStudentCode={setSelectedStudentCode}
            onSubmitApproval={handleSubmitApproval}
            onDeleteApproval={handleDeleteApproval}
            onDeleteEnrollment={handleDeleteEnrollment}
            lang={lang}
          />
        )}

        {!isAdmin && activeTab === 'study' && <StudyHubTab courses={courses} lang={lang} />}

        {isAdmin && (activeTab === 'savings' || activeTab === 'study') && (
          <CourseSavingsTab
            courses={courses}
            sections={sections}
            enrollments={enrollments}
            approvals={approvals}
            lang={lang}
          />
        )}

        {isAdmin && activeTab === 'students' && (
          <StudentsTab
            students={students}
            onUpdateStudent={handleUpdateStudent}
            lang={lang}
          />
        )}

        {isAdmin && activeTab === 'approvals' && (
          <ApprovalsTab
            approvals={approvals}
            enrollments={enrollments}
            sections={sections}
            students={students}
            onApprove={handleApprove}
            onReject={handleReject}
            onDeleteApproval={handleDeleteApproval}
            onDeleteEnrollment={handleDeleteEnrollment}
            onUpdateEnrollment={handleUpdateEnrollment}
            lang={lang}
          />
        )}

        {isAdmin && activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            onSaveSettings={handleSaveSettings}
            lang={lang}
          />
        )}
      </main>

      {/* Auto-Hidden Floating Navigation Dock */}
      <nav
        aria-label={isEn ? 'Quick navigation' : 'التنقل السريع'}
        className="fixed bottom-2 inset-x-0 z-40 px-4 flex flex-col items-center pointer-events-none transition-all duration-300 ease-out"
      >
        <div
          onMouseEnter={openDock}
          onMouseLeave={scheduleCloseDock}
          onFocus={openDock}
          onBlur={scheduleCloseDock}
          className={`h-12 rounded-full bg-[#04112E]/92 backdrop-blur-xl border border-blue-400/25 px-2.5 flex items-center gap-1.5 transition-all duration-250 ease-out ${
            dockOpen
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 scale-95 pointer-events-none translate-y-2'
          } shadow-[0_14px_34px_-6px_rgba(3,12,34,0.75)]`}
        >
          {dockItems.map((item) => {
            const active =
              activeTab === item.id ||
              (item.id === 'hub' && (activeTab === 'students' || activeTab === 'settings'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigateTab(item.id);
                  setDockOpen(false);
                }}
                aria-label={item.label}
                title={item.label}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#EEF5FF] text-[#062266] border border-blue-300/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white shadow-sm'
                    : 'text-blue-200/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border hover:border-blue-400/35 hover:text-white'
                }`}
              >
                {item.icon}
              </button>
            );
          })}
          <span aria-hidden="true" className="w-px h-5 bg-blue-300/20 mx-0.5" />
          <button
            type="button"
            onClick={() => {
              setPreferencesOpen(true);
              setDockOpen(false);
            }}
            aria-label={isEn ? 'Settings' : 'الإعدادات'}
            title={isEn ? 'Settings' : 'الإعدادات'}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border hover:border-blue-400/35 text-blue-100 hover:text-white flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label={isEn ? 'Sign out' : 'تسجيل الخروج'}
            title={isEn ? 'Sign out' : 'تسجيل الخروج'}
            className="h-8 px-3 rounded-full bg-white/10 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isEn ? 'Sign out' : 'تسجيل الخروج'}</span>
          </button>
        </div>

        <button
          type="button"
          aria-label={isEn ? 'Show quick navigation dock' : 'إظهار شريط التنقل السريع'}
          onMouseEnter={openDock}
          onMouseLeave={scheduleCloseDock}
          onClick={() => setDockOpen((prev) => !prev)}
          className={`pointer-events-auto py-1.5 px-5 flex items-center justify-center cursor-pointer transition-opacity duration-200 ${
            dockOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <span className="block w-14 h-1.5 rounded-full bg-blue-500/45 hover:bg-blue-400/80 dark:bg-blue-400/45 dark:hover:bg-blue-300/85 backdrop-blur-sm transition-colors" />
        </button>
      </nav>

      {/* Hidden Preferences & Support Modal triggered by the Settings button */}
      <PreferencesModal
        open={preferencesOpen}
        onClose={() => setPreferencesOpen(false)}
        user={user}
        onSwitchUser={(nextUser) => {
          updateSession(nextUser, true);
          setActiveTab('hub');
          setPreferencesOpen(false);
        }}
        onLogout={() => {
          setPreferencesOpen(false);
          handleLogout();
        }}
        isAdmin={isAdmin}
        settings={settings}
        selectedGov={selectedGov}
        onChangeGov={setSelectedGov}
        studyMode={studyMode}
        onChangeStudyMode={setStudyMode}
        needCertificate={needCertificate}
        onToggleCertificate={setNeedCertificate}
        needInstallment={needInstallment}
        onToggleInstallment={setNeedInstallment}
        hasLaptop={hasLaptop}
        onToggleLaptop={setHasLaptop}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        lang={lang}
        onToggleLang={handleToggleLang}
        coursesViewMode={coursesViewMode}
        onChangeCoursesViewMode={setCoursesViewMode}
        coursesSavedOnly={coursesSavedOnly}
        onToggleCoursesSavedOnly={() => setCoursesSavedOnly((prev) => !prev)}
        savedCoursesCount={savedCourses.length}
        onUpdateAcademyName={handleUpdateAcademyName}
        onResetDb={handleResetDb}
        sidebarNotice={sidebarNotice}
      />
    </div>
  );
}
