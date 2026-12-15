import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  Layers,
  Menu,
  MessageSquare,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import type {
  ActivityCategory,
  AdminDashboardPayload,
  AdminSectionId,
  AiAgentRecord,
  AppLanguage,
  AppStatePayload,
  MenuLabels,
  UserSession,
} from '../../types';
import { CoursesTab } from '../CoursesTab';
import { ApprovalsTab, SettingsTab, StudentsTab } from '../AdminTabs';
import { AdminSidebar } from './AdminSidebar';
import { AdminDashboardHome } from './AdminDashboardHome';
import { UsersManagementView } from './UsersManagementView';
import { AiAgentsView } from './AiAgentsView';
import { ConversationsView } from './ConversationsView';
import { AnalyticsReportsView } from './AnalyticsReportsView';
import { ActivityLogView, NotificationsView } from './NotificationsActivityViews';
import {
  formatNumber,
  localizeNotification,
  localizeServerMessage,
  localizeStorageStatus,
} from '../../utils/i18n';

interface AdminWorkspaceProps {
  user: UserSession;
  appState: AppStatePayload;
  isDark: boolean;
  onToggleTheme: () => void;
  lang: AppLanguage;
  onToggleLang: () => void;
  onOpenPreferences: () => void;
  onLogout: () => void;
  onRequireReauth: () => void;
  onRefreshAppState: () => Promise<boolean>;
  selectedStudentCode: string;
  onChangeStudentCode: (code: string) => void;
  coursesViewMode: 'grid' | 'table' | 'chart';
  coursesSavedOnly: boolean;
  onResetSavedOnly: () => void;
  onToggleSaveCourse: (code: string) => Promise<void>;
  onAddCourse: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteSection: (sectionId: number) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateStudent: (code: string, payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onSubmitApproval: (payload: {
    student_code: string;
    section_id: number;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string; approval_id?: number }>;
  onApprove: (id: number) => Promise<{ ok: boolean; error?: string; receipt_pdf?: string }>;
  onReject: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteApproval: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteEnrollment: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onUpdateEnrollment: (id: number, payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onSaveSettings: (payload: { academy_policy: string; menu_labels: MenuLabels }) => Promise<void>;
  onUpdateAcademyName: (name: string) => Promise<void>;
  onResetDb: () => Promise<void>;
  selectedAgentId: string;
  onSelectAgentId: (id: string) => void;
  onSendMessage: (text: string) => Promise<void>;
  onClearChat: () => Promise<void>;
  sendingChat: boolean;
}

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({
  user,
  appState,
  isDark,
  onToggleTheme,
  lang,
  onToggleLang,
  onOpenPreferences,
  onLogout,
  onRequireReauth,
  onRefreshAppState,
  selectedStudentCode,
  onChangeStudentCode,
  coursesViewMode,
  coursesSavedOnly,
  onResetSavedOnly,
  onToggleSaveCourse,
  onAddCourse,
  onDeleteSection,
  onUpdateStudent,
  onSubmitApproval,
  onApprove,
  onReject,
  onDeleteApproval,
  onDeleteEnrollment,
  onUpdateEnrollment,
  onSaveSettings,
  onUpdateAcademyName,
  onResetDb,
  selectedAgentId,
  onSelectAgentId,
  onSendMessage,
  onClearChat,
  sendingChat,
}) => {
  const isEn = lang === 'en';
  const [activeSection, setActiveSection] = useState<AdminSectionId>('dashboard');
  const [academicSubTab, setAcademicSubTab] = useState<'courses' | 'approvals' | 'students'>('courses');
  const [navHistory, setNavHistory] = useState<
    Array<{ section: AdminSectionId; academicSubTab: 'courses' | 'approvals' | 'students' }>
  >([]);
  const [forceLiveChatSignal, setForceLiveChatSignal] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [sectionMenuOpen, setSectionMenuOpen] = useState(false);
  const sectionMenuRef = useRef<HTMLDivElement | null>(null);
  const [conversationMode, setConversationMode] = useState<'logs' | 'live'>('logs');
  const [usersRoleFilter, setUsersRoleFilter] = useState<'ALL' | 'admin' | 'student'>('ALL');
  const [activityCategory, setActivityCategory] = useState<'ALL' | ActivityCategory>('ALL');
  const [hideTopBarOnScroll, setHideTopBarOnScroll] = useState(false);
  const lastScrollYRef = useRef(0);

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
    setSectionMenuOpen(false);
  }, [activeSection, academicSubTab]);

  const navigateAdmin = useCallback(
    (
      nextSection: AdminSectionId,
      nextAcademicSubTab?: 'courses' | 'approvals' | 'students',
      options?: { openLiveChat?: boolean },
    ) => {
      const targetSubTab = nextAcademicSubTab ?? academicSubTab;
      if (nextSection !== activeSection || targetSubTab !== academicSubTab) {
        setNavHistory((prev) => [
          ...prev.slice(-19),
          { section: activeSection, academicSubTab },
        ]);
      }
      setActiveSection(nextSection);
      if (nextAcademicSubTab) {
        setAcademicSubTab(nextAcademicSubTab);
      }
      if (options?.openLiveChat) {
        setConversationMode('live');
        setForceLiveChatSignal((n) => n + 1);
      }
    },
    [activeSection, academicSubTab],
  );

  const handleGoBack = useCallback(() => {
    if (navHistory.length > 0) {
      const previous = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      setActiveSection(previous.section);
      setAcademicSubTab(previous.academicSubTab);
      return;
    }
    if (activeSection !== 'dashboard') {
      setActiveSection('dashboard');
    }
  }, [navHistory, activeSection]);

  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(true);
  const [dashError, setDashError] = useState<string | null>(null);

  const [createUserSignal, setCreateUserSignal] = useState(0);
  const [createAgentSignal, setCreateAgentSignal] = useState(0);
  const [agentToEdit, setAgentToEdit] = useState<AiAgentRecord | null>(null);

  const [academyNameInput, setAcademyNameInput] = useState(appState.settings.academy_name);
  const [resettingDb, setResettingDb] = useState(false);

  useEffect(() => {
    setAcademyNameInput(appState.settings.academy_name);
  }, [appState.settings.academy_name]);

  const fetchDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingDash(true);
      try {
        const res = await fetch('/api/admin/dashboard');
        if (res.status === 401 || res.status === 403) {
          onRequireReauth();
          return;
        }
        const data = (await res.json()) as AdminDashboardPayload & { error?: string };
        if (!res.ok || !data.ok) {
          setDashError(data.error || 'تعذر تحميل بيانات لوحة تحكم المسؤول.');
        } else {
          setDashboard(data);
          setDashError(null);
        }
      } catch {
        setDashError('تعذر الاتصال بالخادم لجلب إحصائيات الإدارة.');
      } finally {
        if (!silent) setLoadingDash(false);
      }
    },
    [onRequireReauth],
  );

  useEffect(() => {
    void fetchDashboard(false);
    if (activeSection === 'academic' || activeSection === 'analytics') {
      void onRefreshAppState();
    }
  }, [fetchDashboard, onRefreshAppState, activeSection]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void Promise.all([fetchDashboard(true), onRefreshAppState()]);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [fetchDashboard, onRefreshAppState]);

  useEffect(() => {
    if (!notifPopoverOpen && !sectionMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifPopoverOpen && notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifPopoverOpen(false);
      }
      if (sectionMenuOpen && sectionMenuRef.current && !sectionMenuRef.current.contains(e.target as Node)) {
        setSectionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifPopoverOpen, sectionMenuOpen]);

  const refreshAll = async () => {
    await Promise.all([fetchDashboard(true), onRefreshAppState()]);
  };

  // Admin Mutations
  const handleCreateUser = async (payload: {
    username: string;
    fullName: string;
    email: string;
    password: string;
    role: 'admin' | 'student';
  }) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchDashboard(true);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleUpdateUser = async (
    username: string,
    payload: {
      fullName?: string;
      email?: string;
      role?: 'admin' | 'student';
      isActive?: boolean;
      password?: string;
    },
  ) => {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(username)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchDashboard(true);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteUser = async (username: string) => {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(username)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchDashboard(true);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleCreateAgent = async (payload: {
    name: string;
    roleTitle: string;
    description: string;
    systemPrompt: string;
    model: string;
    status: 'active' | 'paused';
    isDefault: boolean;
  }) => {
    try {
      const res = await fetch('/api/admin/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await refreshAll();
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleUpdateAgent = async (
    id: string,
    payload: Partial<{
      name: string;
      roleTitle: string;
      description: string;
      systemPrompt: string;
      model: string;
      status: 'active' | 'paused';
      isDefault: boolean;
    }>,
  ) => {
    try {
      const res = await fetch(`/api/admin/agents/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await refreshAll();
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteAgent = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/agents/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await refreshAll();
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteConversation = async (username: string) => {
    try {
      const res = await fetch(`/api/admin/conversations/${encodeURIComponent(username)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await refreshAll();
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      const res = await fetch('/api/admin/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setDashboard((prev) => (prev ? { ...prev, notifications: data.notifications } : prev));
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleMarkAllNotificationsRead = async (ids: string[]) => {
    try {
      const res = await fetch('/api/admin/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true, ids }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setDashboard((prev) => (prev ? { ...prev, notifications: data.notifications } : prev));
      }
    } catch {
      // Ignore network errors
    }
  };

  const liveApprovals = dashboard?.approvals ?? appState.approvals;
  const liveEnrollments = dashboard?.enrollments ?? appState.enrollments;
  const notifications = dashboard?.notifications || [];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingApprovalsCount =
    dashboard?.stats.pendingApprovals ??
    liveApprovals.filter((a) => a.status === 'PENDING').length;

  const canGoBack = navHistory.length > 0 || activeSection !== 'dashboard';

  const classicTopLinks: Array<{
    id: string;
    label: string;
    isActive: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'hub',
      label: isEn ? 'Home' : 'الرئيسية',
      isActive: activeSection === 'dashboard',
      onClick: () => navigateAdmin('dashboard'),
    },
    {
      id: 'chat',
      label: isEn ? 'Assistant' : 'المساعد',
      isActive: activeSection === 'conversations',
      onClick: () => navigateAdmin('conversations', undefined, { openLiveChat: true }),
    },
    {
      id: 'courses',
      label: isEn ? 'Courses' : 'الدورات',
      isActive: activeSection === 'academic' && academicSubTab === 'courses',
      onClick: () => navigateAdmin('academic', 'courses'),
    },
    {
      id: 'approvals',
      label: isEn ? 'Approvals' : 'الموافقات',
      isActive: activeSection === 'academic' && academicSubTab === 'approvals',
      onClick: () => navigateAdmin('academic', 'approvals'),
    },
    {
      id: 'students',
      label: isEn ? 'Students' : 'الطلاب',
      isActive: activeSection === 'academic' && academicSubTab === 'students',
      onClick: () => navigateAdmin('academic', 'students'),
    },
    {
      id: 'savings',
      label: isEn ? 'Revenue' : 'حساب الإيرادات',
      isActive: activeSection === 'analytics',
      onClick: () => navigateAdmin('analytics'),
    },
  ];

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-[#DCEBFF] via-[#E8F2FF] to-[#D2E5FF] dark:bg-[radial-gradient(circle_at_top,#1B54D1_0%,#103896_48%,#0B286E_100%)] text-slate-900 dark:text-slate-100">
      <AdminSidebar
        activeSection={activeSection}
        onSelectSection={(sec) => navigateAdmin(sec)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unreadNotifications={unreadCount}
        pendingApprovals={pendingApprovalsCount}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        lang={lang}
        onOpenPreferences={onOpenPreferences}
        onLogout={onLogout}
        academyName={appState.settings.academy_name}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floating Glassmorphism Top Navigation Bar (hidden only when scrolling down) */}
        <header
          className={`sticky top-3 z-30 mx-auto mt-3 w-[calc(100%-2rem)] max-w-6xl h-12 px-3 sm:px-5 rounded-2xl border border-blue-400/25 bg-[#051842]/92 backdrop-blur-xl shadow-[0_12px_36px_-10px_rgba(11,75,214,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center justify-between gap-3 transition-all duration-300 ease-out ${
            hideTopBarOnScroll
              ? '-translate-y-20 opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGoBack}
              disabled={!canGoBack}
              aria-label={isEn ? 'Go back' : 'تراجع للخلف'}
              title={isEn ? 'Go back' : 'تراجع للخلف'}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:hover:bg-white/10 text-blue-100 hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default shrink-0"
            >
              <ArrowRight className={`w-3.5 h-3.5 ${isEn ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => navigateAdmin('dashboard')}
              className="flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 ring-1 ring-blue-300/35">
                <img
                  src="/assets/aistudio/image_42eef3d5.png"
                  alt={isEn ? 'Acadex Logo' : 'شعار Acadex'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.24]"
                />
              </div>
              <span className="text-sm font-bold tracking-wide text-white whitespace-nowrap shrink-0">
                <span className="text-[#4DA3FF]">Aca</span>dex
              </span>
            </button>
          </div>

          <nav className="hidden sm:flex flex-1 items-center justify-center gap-5 md:gap-7 lg:gap-9 h-full overflow-x-auto">
            {classicTopLinks.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                className={`relative h-full px-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer flex items-center ${
                  tab.isActive
                    ? 'text-[#60A5FA] font-semibold'
                    : 'text-blue-100/75 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {tab.isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#3B82F6] shadow-[0_0_12px_2px_rgba(59,130,246,0.9)]"
                  />
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenPreferences}
              aria-label={isEn ? 'Settings' : 'الإعدادات'}
              title={isEn ? 'Settings' : 'الإعدادات'}
              className="w-8 h-8 rounded-full bg-white/10 text-blue-100 hover:text-white hover:bg-white/20 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Executive Welcome & Profile Strip */}
        <div className="px-4 sm:px-6 lg:px-8 pt-5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={isEn ? 'Open navigation menu' : 'فتح القائمة الجانبية'}
                className="lg:hidden w-9 h-9 rounded-xl bg-[#C8DFFF] dark:bg-white/10 text-[#0E3A9E] dark:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void refreshAll()}
                title={isEn ? 'Refresh data' : 'تحديث البيانات'}
                aria-label={isEn ? 'Refresh data' : 'تحديث البيانات'}
                className="w-9 h-9 rounded-full bg-[#DCEBFF] dark:bg-white/10 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white border border-blue-300/70 dark:border-blue-300/20 text-[#0E3A9E] dark:text-blue-100 flex items-center justify-center cursor-pointer transition-all"
              >
                <RefreshCw className={`w-4 h-4 ${loadingDash ? 'animate-spin' : ''}`} />
              </button>

              {/* Notifications Popover Trigger */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setSectionMenuOpen(false);
                    setNotifPopoverOpen((prev) => !prev);
                  }}
                  aria-label={isEn ? 'Notifications' : 'الإشعارات'}
                  className="relative w-9 h-9 rounded-full bg-[#DCEBFF] dark:bg-white/10 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white border border-blue-300/70 dark:border-blue-300/20 text-[#0E3A9E] dark:text-blue-100 flex items-center justify-center cursor-pointer transition-all"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span
                      className={`absolute -top-1 ${
                        isEn ? '-right-1' : '-left-1'
                      } min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums`}
                    >
                      {formatNumber(unreadCount, lang)}
                    </span>
                  )}
                </button>

                {notifPopoverOpen && (
                  <div
                    className={`absolute ${
                      isEn ? 'right-0' : 'left-0'
                    } mt-2 w-80 max-w-[90vw] rounded-2xl border border-blue-300/80 dark:border-blue-300/25 bg-[#F5F9FF] dark:bg-[#071D52] shadow-2xl p-3 space-y-2 z-50`}
                  >
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-blue-200/70 dark:border-blue-400/20">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {isEn
                          ? `Notifications (${formatNumber(unreadCount, lang)})`
                          : `الإشعارات (${unreadCount})`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifPopoverOpen(false);
                          setActiveSection('notifications');
                        }}
                        className="text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        {isEn ? 'View All' : 'عرض الكل'}
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="py-5 text-center text-xs text-slate-500 dark:text-blue-200/75">
                        {isEn ? 'No new notifications.' : 'لا توجد إشعارات جديدة.'}
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-72 overflow-y-auto">
                        {notifications.slice(0, 5).map((n) => {
                          const loc = localizeNotification(n, lang);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                setNotifPopoverOpen(false);
                                void handleMarkNotificationRead(n.id);
                                setActiveSection(n.targetSection);
                              }}
                              className={`w-full ${
                                isEn ? 'text-left' : 'text-right'
                              } p-2.5 rounded-xl transition-colors cursor-pointer ${
                                n.read
                                  ? 'hover:bg-blue-50 dark:hover:bg-white/5 opacity-75'
                                  : 'bg-[#DCEBFF]/80 dark:bg-blue-500/15 hover:bg-[#C8DFFF]'
                              }`}
                            >
                              <div className="text-xs font-bold text-slate-900 dark:text-white">{loc.title}</div>
                              <div className="text-[11px] text-slate-600 dark:text-blue-200/80 line-clamp-2 mt-0.5">
                                {loc.message}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Contextual Section Action Popover (alongside Refresh & Notifications) */}
              {(activeSection === 'academic' ||
                activeSection === 'conversations' ||
                activeSection === 'users' ||
                activeSection === 'activity') && (
                <div className="relative" ref={sectionMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifPopoverOpen(false);
                      setSectionMenuOpen((prev) => !prev);
                    }}
                    aria-label={
                      activeSection === 'academic'
                        ? isEn
                          ? 'Academic Data Sections'
                          : 'أقسام البيانات الأكاديمية'
                        : activeSection === 'conversations'
                        ? isEn
                          ? 'Switch Conversation View'
                          : 'تبديل وضع المحادثات'
                        : activeSection === 'users'
                        ? isEn
                          ? 'Filter by Role'
                          : 'تصفية حسب الصلاحية'
                        : isEn
                        ? 'Filter Activity Log'
                        : 'تصفية سجل النشاطات'
                    }
                    title={
                      activeSection === 'academic'
                        ? isEn
                          ? 'Academic Data Sections'
                          : 'أقسام البيانات الأكاديمية'
                        : activeSection === 'conversations'
                        ? isEn
                          ? 'Switch Conversation View'
                          : 'تبديل وضع المحادثات'
                        : activeSection === 'users'
                        ? isEn
                          ? 'Filter by Role'
                          : 'تصفية حسب الصلاحية'
                        : isEn
                        ? 'Filter Activity Log'
                        : 'تصفية سجل النشاطات'
                    }
                    className="relative w-9 h-9 rounded-full bg-[#DCEBFF] dark:bg-white/10 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white border border-blue-300/70 dark:border-blue-300/20 text-[#0E3A9E] dark:text-blue-100 flex items-center justify-center cursor-pointer transition-all"
                  >
                    {activeSection === 'academic' ? (
                      <Layers className="w-4 h-4" />
                    ) : activeSection === 'conversations' ? (
                      <MessageSquare className="w-4 h-4" />
                    ) : (
                      <SlidersHorizontal className="w-4 h-4" />
                    )}

                    {activeSection === 'academic' && pendingApprovalsCount > 0 && (
                      <span
                        className={`absolute -top-1 ${
                          isEn ? '-right-1' : '-left-1'
                        } min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums`}
                      >
                        {formatNumber(pendingApprovalsCount, lang)}
                      </span>
                    )}
                    {activeSection === 'conversations' && (dashboard?.conversations?.length || 0) > 0 && (
                      <span
                        className={`absolute -top-1 ${
                          isEn ? '-right-1' : '-left-1'
                        } min-w-[18px] h-[18px] px-1 rounded-full bg-[#2B82FF] text-white text-[10px] font-bold flex items-center justify-center tabular-nums`}
                      >
                        {formatNumber(dashboard?.conversations?.length || 0, lang)}
                      </span>
                    )}
                    {((activeSection === 'users' && usersRoleFilter !== 'ALL') ||
                      (activeSection === 'activity' && activityCategory !== 'ALL')) && (
                      <span
                        aria-hidden="true"
                        className={`absolute -top-0.5 ${
                          isEn ? '-right-0.5' : '-left-0.5'
                        } w-2.5 h-2.5 rounded-full bg-[#2B82FF] ring-2 ring-[#E8F2FF] dark:ring-[#0B286E]`}
                      />
                    )}
                  </button>

                  {sectionMenuOpen && (
                    <div
                      className={`absolute ${
                        isEn ? 'right-0' : 'left-0'
                      } mt-2 w-60 max-w-[90vw] rounded-2xl border border-blue-300/80 dark:border-blue-300/25 bg-[#F5F9FF] dark:bg-[#071D52] shadow-2xl p-2.5 space-y-1.5 z-50`}
                    >
                      <div className="px-1.5 pb-1.5 border-b border-blue-200/70 dark:border-blue-400/20 text-xs font-bold text-slate-900 dark:text-white">
                        {activeSection === 'academic'
                          ? isEn
                            ? 'Academic Sections'
                            : 'الأقسام الأكاديمية'
                          : activeSection === 'conversations'
                          ? isEn
                            ? 'Conversations View'
                            : 'عرض المحادثات'
                          : activeSection === 'users'
                          ? isEn
                            ? 'Filter by Role'
                            : 'تصفية الصلاحية'
                          : isEn
                          ? 'Filter Activity'
                          : 'تصفية السجل'}
                      </div>

                      {activeSection === 'academic' && (
                        <div className="space-y-1">
                          {[
                            {
                              id: 'courses' as const,
                              label: isEn ? 'Courses & Sections' : 'الدورات والشُعب',
                              icon: <BookOpen className="w-3.5 h-3.5" />,
                            },
                            {
                              id: 'approvals' as const,
                              label: isEn
                                ? `Approvals (${formatNumber(pendingApprovalsCount, lang)})`
                                : `الموافقات (${pendingApprovalsCount})`,
                              icon: <ClipboardCheck className="w-3.5 h-3.5" />,
                            },
                            {
                              id: 'students' as const,
                              label: isEn ? 'Trainees' : 'المتدربون',
                              icon: <Users className="w-3.5 h-3.5" />,
                            },
                          ].map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                navigateAdmin('academic', tab.id);
                                setSectionMenuOpen(false);
                              }}
                              className={`w-full ${
                                isEn ? 'text-left' : 'text-right'
                              } px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                                academicSubTab === tab.id
                                  ? 'bg-[#DCEBFF] dark:bg-[#103896] text-[#0E3A9E] dark:text-white border border-[#2B82FF]/50'
                                  : 'text-slate-700 dark:text-blue-100'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                {tab.icon}
                                <span>{tab.label}</span>
                              </span>
                              {academicSubTab === tab.id && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          ))}
                        </div>
                      )}

                      {activeSection === 'conversations' && (
                        <div className="space-y-1">
                          {[
                            {
                              id: 'logs' as const,
                              label: isEn
                                ? `Chat Logs (${formatNumber(dashboard?.conversations?.length || 0, lang)})`
                                : `سجل المحادثات (${dashboard?.conversations?.length || 0})`,
                            },
                            {
                              id: 'live' as const,
                              label: isEn ? 'Live Smart Assistant' : 'المساعد الذكي المباشر',
                            },
                          ].map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setConversationMode(item.id);
                                setSectionMenuOpen(false);
                              }}
                              className={`w-full ${
                                isEn ? 'text-left' : 'text-right'
                              } px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                                conversationMode === item.id
                                  ? 'bg-[#DCEBFF] dark:bg-[#103896] text-[#0E3A9E] dark:text-white border border-[#2B82FF]/50'
                                  : 'text-slate-700 dark:text-blue-100'
                              }`}
                            >
                              <span>{item.label}</span>
                              {conversationMode === item.id && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          ))}
                        </div>
                      )}

                      {activeSection === 'users' && (
                        <div className="space-y-1">
                          {[
                            { id: 'ALL' as const, label: isEn ? 'All' : 'الكل' },
                            { id: 'admin' as const, label: isEn ? 'Admins' : 'المسؤولون' },
                            { id: 'student' as const, label: isEn ? 'Trainees' : 'المتدربون' },
                          ].map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setUsersRoleFilter(tab.id);
                                setSectionMenuOpen(false);
                              }}
                              className={`w-full ${
                                isEn ? 'text-left' : 'text-right'
                              } px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                                usersRoleFilter === tab.id
                                  ? 'bg-[#DCEBFF] dark:bg-[#103896] text-[#0E3A9E] dark:text-white border border-[#2B82FF]/50'
                                  : 'text-slate-700 dark:text-blue-100'
                              }`}
                            >
                              <span>{tab.label}</span>
                              {usersRoleFilter === tab.id && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          ))}
                        </div>
                      )}

                      {activeSection === 'activity' && (
                        <div className="space-y-1">
                          {(
                            [
                              { id: 'ALL', label: isEn ? 'All' : 'الكل' },
                              { id: 'user', label: isEn ? 'Users' : 'المستخدمون' },
                              { id: 'agent', label: isEn ? 'Agents' : 'الوكلاء' },
                              { id: 'chat', label: isEn ? 'Chats' : 'المحادثات' },
                              { id: 'academic', label: isEn ? 'Academic' : 'الأكاديمية' },
                              { id: 'settings', label: isEn ? 'Settings' : 'الإعدادات' },
                              { id: 'system', label: isEn ? 'System & Errors' : 'النظام والأخطاء' },
                            ] as Array<{ id: 'ALL' | ActivityCategory; label: string }>
                          ).map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setActivityCategory(cat.id);
                                setSectionMenuOpen(false);
                              }}
                              className={`w-full ${
                                isEn ? 'text-left' : 'text-right'
                              } px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                                activityCategory === cat.id
                                  ? 'bg-[#DCEBFF] dark:bg-[#103896] text-[#0E3A9E] dark:text-white border border-[#2B82FF]/50'
                                  : 'text-slate-700 dark:text-blue-100'
                              }`}
                            >
                              <span>{cat.label}</span>
                              {activityCategory === cat.id && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
          {dashError && (
            <div className="rounded-2xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-xs sm:text-sm text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{localizeServerMessage(dashError, lang)}</span>
              </div>
              <button
                type="button"
                onClick={() => void fetchDashboard(false)}
                className="px-3.5 py-1 rounded-full bg-red-600 text-white text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Retry' : 'إعادة المحاولة'}
              </button>
            </div>
          )}

          {loadingDash && !dashboard ? (
            <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/90 dark:bg-[#0A2363]/80 p-12 text-center space-y-3">
              <RefreshCw className="w-7 h-7 text-[#2B82FF] mx-auto animate-spin" />
              <div className="text-sm font-semibold text-slate-700 dark:text-blue-100">
                {isEn ? 'Loading Acadex admin dashboard...' : 'جاري تحميل بيانات لوحة تحكم Acadex...'}
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && dashboard && (
                <AdminDashboardHome
                  data={dashboard}
                  lang={lang}
                  onNavigate={(sec) => navigateAdmin(sec)}
                  onQuickAddUser={() => {
                    navigateAdmin('users');
                    setCreateUserSignal((n) => n + 1);
                  }}
                  onQuickCreateAgent={() => {
                    navigateAdmin('agents');
                    setCreateAgentSignal((n) => n + 1);
                  }}
                  onManageAgent={(agent) => {
                    setAgentToEdit(agent);
                    navigateAdmin('agents');
                  }}
                />
              )}

              {activeSection === 'users' && dashboard && (
                <UsersManagementView
                  users={dashboard.users}
                  currentUsername={user.username}
                  roleFilter={usersRoleFilter}
                  openCreateSignal={createUserSignal}
                  onCreateUser={handleCreateUser}
                  onUpdateUser={handleUpdateUser}
                  onDeleteUser={handleDeleteUser}
                  lang={lang}
                />
              )}

              {activeSection === 'agents' && dashboard && (
                <AiAgentsView
                  agents={dashboard.agents}
                  openCreateSignal={createAgentSignal}
                  selectedAgentToEdit={agentToEdit}
                  onClearSelectedAgentToEdit={() => setAgentToEdit(null)}
                  onCreateAgent={handleCreateAgent}
                  onUpdateAgent={handleUpdateAgent}
                  onDeleteAgent={handleDeleteAgent}
                  lang={lang}
                />
              )}

              {activeSection === 'conversations' && (
                <ConversationsView
                  conversations={dashboard?.conversations || []}
                  adminMessages={appState.chatMessages}
                  agents={appState.agents || []}
                  selectedAgentId={selectedAgentId}
                  onSelectAgentId={onSelectAgentId}
                  onSendMessage={onSendMessage}
                  onClearOwnChat={onClearChat}
                  sendingChat={sendingChat}
                  onDeleteConversation={handleDeleteConversation}
                  forceLiveSignal={forceLiveChatSignal}
                  mode={conversationMode}
                  onChangeMode={setConversationMode}
                  lang={lang}
                />
              )}

              {activeSection === 'academic' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {isEn ? 'Academic Data Management' : 'إدارة البيانات الأكاديمية'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-blue-200/75">
                      {isEn
                        ? 'Courses & sections, enrollment approvals & receipts, and trainee profiles'
                        : 'الدورات والشُعب، اعتماد طلبات التسجيل والإيصالات، وملفات المتدربين'}
                    </p>
                  </div>

                  {academicSubTab === 'courses' && (
                    <CoursesTab
                      sections={appState.sections}
                      students={appState.students}
                      approvals={liveApprovals}
                      enrollments={liveEnrollments}
                      savedCourses={appState.savedCourses}
                      onToggleSaveCourse={onToggleSaveCourse}
                      viewMode={coursesViewMode}
                      savedOnly={coursesSavedOnly}
                      onResetSavedOnly={onResetSavedOnly}
                      selectedStudentCode={selectedStudentCode}
                      onChangeStudentCode={onChangeStudentCode}
                      isAdmin
                      lang={lang}
                      onAddCourse={async (payload) => {
                        const res = await onAddCourse(payload);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                      onDeleteSection={async (secId) => {
                        const res = await onDeleteSection(secId);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                      onSubmitApproval={async (payload) => {
                        const res = await onSubmitApproval(payload);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                    />
                  )}

                  {academicSubTab === 'approvals' && (
                    <ApprovalsTab
                      approvals={liveApprovals}
                      enrollments={liveEnrollments}
                      sections={appState.sections}
                      students={appState.students}
                      lang={lang}
                      onApprove={async (id) => {
                        const res = await onApprove(id);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                      onReject={async (id) => {
                        const res = await onReject(id);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                      onDeleteApproval={async (id) => {
                        const res = await onDeleteApproval(id);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                      onDeleteEnrollment={async (id) => {
                        const res = await onDeleteEnrollment(id);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                      onUpdateEnrollment={async (id, payload) => {
                        const res = await onUpdateEnrollment(id, payload);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                    />
                  )}

                  {academicSubTab === 'students' && (
                    <StudentsTab
                      students={appState.students}
                      lang={lang}
                      onUpdateStudent={async (code, payload) => {
                        const res = await onUpdateStudent(code, payload);
                        if (res.ok) await fetchDashboard(true);
                        return res;
                      }}
                    />
                  )}
                </div>
              )}

              {activeSection === 'analytics' && dashboard && (
                <AnalyticsReportsView
                  dashboard={dashboard}
                  courses={appState.courses}
                  sections={appState.sections}
                  enrollments={liveEnrollments}
                  approvals={liveApprovals}
                  lang={lang}
                />
              )}

              {activeSection === 'notifications' && (
                <NotificationsView
                  notifications={notifications}
                  onMarkRead={handleMarkNotificationRead}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                  onNavigate={(sec) => navigateAdmin(sec)}
                  lang={lang}
                />
              )}

              {activeSection === 'activity' && (
                <ActivityLogView
                  logs={dashboard?.activityLogs || []}
                  category={activityCategory}
                  lang={lang}
                />
              )}

              {activeSection === 'settings' && (
                <div className="space-y-6">
                  <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 max-w-3xl space-y-4 shadow-sm">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {isEn ? 'Platform Identity & Database' : 'الهوية العامة وقاعدة البيانات'}
                    </h3>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={academyNameInput}
                        onChange={(e) => setAcademyNameInput(e.target.value)}
                        aria-label={isEn ? 'Academy Name' : 'اسم الأكاديمية'}
                        className="flex-1 min-h-[42px] px-4 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateAcademyName(academyNameInput);
                          await fetchDashboard(true);
                        }}
                        className="min-h-[42px] px-5 py-2 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Save Platform Name' : 'حفظ اسم المنصة'}
                      </button>
                      <button
                        type="button"
                        disabled={resettingDb}
                        onClick={async () => {
                          setResettingDb(true);
                          await onResetDb();
                          await fetchDashboard(true);
                          setResettingDb(false);
                        }}
                        className="min-h-[42px] px-5 py-2 rounded-full border border-rose-300/80 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 hover:bg-rose-600 hover:text-white transition-colors text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {resettingDb
                          ? isEn
                            ? 'Resetting...'
                            : 'جاري إعادة الضبط...'
                          : isEn
                          ? 'Reset Default Data'
                          : 'إعادة بناء البيانات الافتراضية'}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-blue-200/70 dark:border-blue-400/20 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {isEn ? 'Platform Language' : 'لغة المنصة'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-blue-200/75">
                            {isEn ? 'Current: English (LTR)' : 'الحالية: العربية (RTL)'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleLang}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all text-xs font-bold cursor-pointer whitespace-nowrap shadow-xs"
                      >
                        {isEn ? 'التبديل إلى العربية' : 'Switch to English'}
                      </button>
                    </div>
                    {dashboard && (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-blue-200/80 pt-1">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          {isEn
                            ? `Storage Status: ${localizeStorageStatus(dashboard.systemHealth.storageStatus, lang)}`
                            : `حالة التخزين: ${dashboard.systemHealth.storageStatus}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isEn
                            ? `Gemini AI Key: ${dashboard.systemHealth.apiKeyConfigured ? 'Configured & Active' : 'Not Configured'}`
                            : `مفتاح Gemini AI: ${dashboard.systemHealth.apiKeyConfigured ? 'مهيأ ويعمل' : 'غير مضبوط'}`}
                        </span>
                      </div>
                    )}
                  </div>

                  <SettingsTab
                    settings={appState.settings}
                    lang={lang}
                    onSaveSettings={async (payload) => {
                      await onSaveSettings(payload);
                      await fetchDashboard(true);
                    }}
                  />
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
