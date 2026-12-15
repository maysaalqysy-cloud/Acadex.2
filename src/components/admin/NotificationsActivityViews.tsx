import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  Bell,
  Bot,
  CheckCheck,
  CheckCircle2,
  MessageSquare,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import type {
  ActivityCategory,
  ActivityLogEntry,
  AdminNotification,
  AdminSectionId,
  AppLanguage,
} from '../../types';
import {
  formatDateTime,
  formatNumber,
  localizeActivityLog,
  localizeNotification,
} from '../../utils/i18n';

interface NotificationsViewProps {
  notifications: AdminNotification[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: (ids: string[]) => Promise<void>;
  onNavigate: (section: AdminSectionId) => void;
  lang?: AppLanguage;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
  const SectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {isEn ? 'Notifications & Alerts Center' : 'مركز الإشعارات والتنبيهات'}
            </h2>
            <p className="text-xs text-blue-100/80 mt-0.5 tabular-nums">
              {isEn
                ? `Live alerts linked to system health, pending requests, and sections (${formatNumber(
                    unreadIds.length,
                    lang,
                  )} unread)`
                : `إشعارات فعلية مرتبطة بحالة النظام، الطلبات المعلقة، والشُعب (${unreadIds.length} غير مقروء)`}
            </p>
          </div>
        </div>

        {unreadIds.length > 0 && (
          <button
            type="button"
            onClick={() => onMarkAllRead(unreadIds)}
            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#EEF5FF] text-[#062266] hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white border border-blue-300/50 transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            <span>{isEn ? 'Mark All as Read' : 'تحديد الكل كمقروء'}</span>
          </button>
        )}
      </section>

      {notifications.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF]/85 dark:bg-[#0A2363]/75 p-8 text-center text-sm text-slate-600 dark:text-blue-100/80">
          {isEn
            ? 'No active alerts right now; all systems are operating normally.'
            : 'لا توجد تنبيهات نشطة حالياً؛ جميع الأنظمة تعمل بصورة طبيعية.'}
        </div>
      ) : (
        <div className="divide-y divide-blue-200/70 dark:divide-blue-400/15 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
          {notifications.map((n) => {
            const loc = localizeNotification(n, lang);
            return (
              <div
                key={n.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  n.read ? 'opacity-75' : 'bg-[#DCEBFF]/45 dark:bg-blue-500/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      n.severity === 'error'
                        ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300'
                        : n.severity === 'warning'
                        ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300'
                        : 'bg-[#C8DFFF] dark:bg-blue-500/20 text-[#1565FF] dark:text-[#60A5FA]'
                    }`}
                  >
                    {n.severity === 'error' || n.severity === 'warning' ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <Bell className="w-5 h-5" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{loc.title}</span>
                      {!n.read && (
                        <span className="text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA]">
                          · {isEn ? 'New' : 'جديد'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-blue-100/80 leading-relaxed">{loc.message}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(n.targetSection)}
                    className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isEn ? 'View Section' : 'عرض القسم'}</span>
                    <SectionArrow className="w-3.5 h-3.5" />
                  </button>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="min-h-[34px] px-3 py-1 rounded-full border border-blue-300/80 dark:border-blue-400/25 text-xs font-semibold text-slate-700 dark:text-blue-100 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all cursor-pointer"
                    >
                      {isEn ? 'Mark Read' : 'تمت القراءة'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ActivityLogViewProps {
  logs: ActivityLogEntry[];
  category?: 'ALL' | ActivityCategory;
  lang?: AppLanguage;
}

export const ActivityLogView: React.FC<ActivityLogViewProps> = ({
  logs,
  category = 'ALL',
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (category !== 'ALL' && l.type !== category) return false;
      if (!q) return true;
      const locEn = localizeActivityLog(l, 'en');
      return (
        l.title.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        locEn.title.toLowerCase().includes(q) ||
        locEn.description.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q)
      );
    });
  }, [logs, category, search]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
          <Activity className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {isEn ? 'Activity & Audit Log' : 'سجل النشاطات والتدقيق (Activity Log)'}
          </h2>
          <p className="text-xs text-blue-100/80 mt-0.5 tabular-nums">
            {isEn
              ? `Timestamped audit trail for admin operations, users, AI agents, and system alerts (${formatNumber(
                  logs.length,
                  lang,
                )} events)`
              : `سجل زمني موثق لجميع العمليات الإدارية، المستخدمين، الوكلاء الذكيين، وتنبيهات النظام (${logs.length} حدث)`}
          </p>
        </div>
      </section>

      <div className="relative w-full md:w-80">
        <Search
          className={`w-4 h-4 text-slate-400 dark:text-blue-200/70 absolute ${
            isEn ? 'left-3.5' : 'right-3.5'
          } top-1/2 -translate-y-1/2 pointer-events-none`}
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isEn ? 'Search log or actor...' : 'بحث في السجل أو المنفذ...'}
          className={`w-full min-h-[40px] ${
            isEn ? 'pl-10 pr-4' : 'pr-10 pl-4'
          } py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#EEF5FF] dark:bg-[#0A2363] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]`}
        />
      </div>

      {filteredLogs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF]/85 dark:bg-[#0A2363]/75 p-8 text-center text-sm text-slate-600 dark:text-blue-100/80">
          {isEn ? 'No events match the current filter.' : 'لا توجد أحداث مطابقة للتصفية الحالية.'}
        </div>
      ) : (
        <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl divide-y divide-blue-200/70 dark:divide-blue-400/15 overflow-hidden shadow-sm">
          {filteredLogs.map((log) => {
            const loc = localizeActivityLog(log, lang);
            return (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      log.severity === 'error'
                        ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300'
                        : log.severity === 'warning'
                        ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300'
                        : log.severity === 'success'
                        ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                        : 'bg-[#DCEBFF] dark:bg-blue-500/20 text-[#1565FF] dark:text-[#60A5FA]'
                    }`}
                  >
                    {log.severity === 'error' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : log.type === 'agent' ? (
                      <Bot className="w-4 h-4" />
                    ) : log.type === 'user' ? (
                      <Users className="w-4 h-4" />
                    ) : log.type === 'settings' ? (
                      <Settings className="w-4 h-4" />
                    ) : log.type === 'chat' ? (
                      <MessageSquare className="w-4 h-4" />
                    ) : log.severity === 'success' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Activity className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{loc.title}</div>
                    <p className="text-xs text-slate-600 dark:text-blue-100/80 mt-0.5">{loc.description}</p>
                  </div>
                </div>

                <div
                  className={`${
                    isEn ? 'text-left sm:text-right' : 'text-right sm:text-left'
                  } text-[11px] text-slate-500 dark:text-blue-200/75 tabular-nums shrink-0`}
                >
                  <div className="font-mono font-semibold text-[#1565FF] dark:text-[#60A5FA]">@{log.actor}</div>
                  <div>
                    {formatDateTime(log.createdAt, lang, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
