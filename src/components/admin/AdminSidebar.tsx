import React from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Settings,
  SlidersHorizontal,
  Sun,
  Users,
  X,
} from 'lucide-react';
import type { AdminSectionId, AppLanguage } from '../../types';
import { formatNumber, localizeAcademyName } from '../../utils/i18n';

export interface AdminNavItem {
  id: AdminSectionId;
  arLabel: string;
  enLabel: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

interface AdminSidebarProps {
  activeSection: AdminSectionId;
  onSelectSection: (section: AdminSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadNotifications: number;
  pendingApprovals: number;
  isDark: boolean;
  onToggleTheme: () => void;
  lang?: AppLanguage;
  onOpenPreferences: () => void;
  onLogout: () => void;
  academyName: string;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadNotifications,
  pendingApprovals,
  isDark,
  onToggleTheme,
  lang = 'ar',
  onOpenPreferences,
  onLogout,
  academyName,
}) => {
  const isEn = lang === 'en';
  const navItems: AdminNavItem[] = [
    { id: 'dashboard', arLabel: 'الرئيسية', enLabel: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    { id: 'users', arLabel: 'إدارة المستخدمين', enLabel: 'Users Management', icon: <Users className="w-4 h-4 shrink-0" /> },
    { id: 'agents', arLabel: 'إدارة الوكلاء الذكيين', enLabel: 'AI Agents', icon: <Bot className="w-4 h-4 shrink-0" /> },
    { id: 'conversations', arLabel: 'المحادثات', enLabel: 'Conversations', icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    {
      id: 'academic',
      arLabel: 'البيانات الأكاديمية',
      enLabel: 'Academic Data',
      icon: <GraduationCap className="w-4 h-4 shrink-0" />,
      badgeCount: pendingApprovals > 0 ? pendingApprovals : undefined,
    },
    { id: 'analytics', arLabel: 'التحليلات والإحصائيات', enLabel: 'Analytics', icon: <BarChart3 className="w-4 h-4 shrink-0" /> },
    {
      id: 'notifications',
      arLabel: 'الإشعارات',
      enLabel: 'Notifications',
      icon: <Bell className="w-4 h-4 shrink-0" />,
      badgeCount: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
    { id: 'activity', arLabel: 'سجل النشاطات', enLabel: 'Activity Log', icon: <Activity className="w-4 h-4 shrink-0" /> },
    { id: 'settings', arLabel: 'الإعدادات', enLabel: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const handleNavClick = (id: AdminSectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div
      className={`h-full flex flex-col bg-[#051842]/96 dark:bg-[#04112E]/96 text-white ${
        isEn ? 'border-r' : 'border-l'
      } border-blue-400/20 shadow-[0_18px_48px_-14px_rgba(3,12,34,0.85)]`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-blue-400/20 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className={`flex items-center gap-2.5 min-w-0 cursor-pointer ${isEn ? 'text-left' : 'text-right'}`}
        >
          <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 ring-1 ring-blue-300/35 bg-[#0E53D6]">
            <img
              src="/assets/aistudio/image_42eef3d5.png"
              alt={isEn ? 'Acadex Logo' : 'شعار Acadex'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.24]"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-wide text-white truncate">
                <span className="text-[#4DA3FF]">Aca</span>dex Admin
              </div>
              <div className="text-[10px] text-blue-200/70 truncate">
                {localizeAcademyName(academyName, lang)}
              </div>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={
            collapsed
              ? isEn
                ? 'Expand sidebar'
                : 'توسيع القائمة الجانبية'
              : isEn
              ? 'Collapse sidebar'
              : 'طي القائمة الجانبية'
          }
          title={
            collapsed
              ? isEn
                ? 'Expand sidebar'
                : 'توسيع القائمة'
              : isEn
              ? 'Collapse sidebar'
              : 'طي القائمة'
          }
          className="hidden lg:flex w-8 h-8 rounded-lg bg-white/8 hover:bg-white/15 text-blue-100 items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          {isEn ? (
            collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )
          ) : collapsed ? (
            <ChevronLeft className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={isEn ? 'Close menu' : 'إغلاق القائمة'}
          className="lg:hidden w-8 h-8 rounded-lg bg-white/8 hover:bg-white/15 text-blue-100 flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label={isEn ? 'Dashboard navigation' : 'قائمة لوحة التحكم'} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              title={collapsed ? (isEn ? item.enLabel : item.arLabel) : undefined}
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white hover:shadow-md hover:shadow-blue-950/40 ${
                isEn ? 'text-left' : 'text-right'
              } ${
                isActive
                  ? 'bg-white/14 text-white border border-blue-400/35'
                  : 'text-blue-100/80'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={isActive ? 'text-white' : 'text-[#60A5FA]'}>{item.icon}</span>
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate whitespace-nowrap">
                      {isEn ? item.enLabel : item.arLabel}
                    </div>
                  </div>
                )}
              </div>

              {!collapsed && item.badgeCount !== undefined && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-white text-[#0E53D6]'
                      : 'bg-amber-400/20 text-amber-300 border border-amber-300/35'
                  }`}
                >
                  {formatNumber(item.badgeCount, lang)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Controls */}
      <div className="p-3 border-t border-blue-400/20 space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          title={isEn ? 'Toggle Theme' : 'تبديل المظهر'}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white/8 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] text-xs font-medium text-blue-100 hover:text-white flex items-center justify-center lg:justify-start gap-2.5 transition-all cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-300 shrink-0" /> : <Moon className="w-4 h-4 text-[#60A5FA] shrink-0" />}
          {!collapsed && (
            <span className="truncate">
              {isEn ? (isDark ? 'Light Mode' : 'Dark Mode') : isDark ? 'المظهر النهاري' : 'المظهر الليلي'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenPreferences}
          title={isEn ? 'Settings & Preferences' : 'تفضيلات المنصة'}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white/8 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] text-xs font-medium text-blue-100 hover:text-white flex items-center justify-center lg:justify-start gap-2.5 transition-all cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#60A5FA] shrink-0" />
          {!collapsed && <span className="truncate">{isEn ? 'Quick Preferences' : 'التفضيلات السريعة'}</span>}
        </button>

        <button
          type="button"
          onClick={onLogout}
          title={isEn ? 'Sign Out' : 'تسجيل الخروج'}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-600 border border-rose-400/25 text-xs font-bold text-rose-100 hover:text-white flex items-center justify-center lg:justify-start gap-2.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">{isEn ? 'Sign Out' : 'تسجيل الخروج'}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex"
          onClick={onCloseMobile}
        >
          <aside
            className="w-[272px] max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
