import React, { useMemo } from 'react';
import { BarChart3, Bot, MessageSquare, TrendingUp } from 'lucide-react';
import type {
  AdminDashboardPayload,
  AppLanguage,
  Approval,
  Course,
  Enrollment,
  JoinedSection,
} from '../../types';
import { CourseSavingsTab } from '../CourseSavingsTab';
import { formatNumber, localizeAgentName, localizeDayLabel } from '../../utils/i18n';

interface AnalyticsReportsViewProps {
  dashboard: AdminDashboardPayload;
  courses: Course[];
  sections: JoinedSection[];
  enrollments: Enrollment[];
  approvals: Approval[];
  lang?: AppLanguage;
}

export const AnalyticsReportsView: React.FC<AnalyticsReportsViewProps> = ({
  dashboard,
  courses,
  sections,
  enrollments,
  approvals,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const { weeklyActivity, agentUsage, stats } = dashboard;

  const totals7Days = useMemo(() => {
    return weeklyActivity.reduce(
      (acc, day) => ({
        logins: acc.logins + day.logins,
        conversations: acc.conversations + day.conversations,
        messages: acc.messages + day.messages,
        actions: acc.actions + day.actions,
      }),
      { logins: 0, conversations: 0, messages: 0, actions: 0 },
    );
  }, [weeklyActivity]);

  const maxWeeklyActions = Math.max(1, ...weeklyActivity.map((d) => Math.max(d.actions, d.messages)));

  return (
    <div className="space-y-6">
      {/* Platform Telemetry Summary */}
      <section className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {isEn ? 'Operational & Financial Analytics' : 'التحليلات والتقارير التشغيلية والمالية'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-blue-200/75">
                {isEn
                  ? 'Weekly agent & user activity metrics alongside course revenue reports'
                  : 'إحصائيات التفاعل الأسبوعية للوكلاء والمستخدمين إلى جانب تقارير إيرادات الدورات'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
          <div className="rounded-2xl bg-[#DCEBFF]/80 dark:bg-[#05143B]/85 border border-blue-200/80 dark:border-blue-400/20 p-4">
            <div className="text-[11px] text-slate-500 dark:text-blue-200/75">
              {isEn ? 'Weekly Actions' : 'عمليات الأسبوع'}
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {formatNumber(totals7Days.actions, lang)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#DCEBFF]/80 dark:bg-[#05143B]/85 border border-blue-200/80 dark:border-blue-400/20 p-4">
            <div className="text-[11px] text-slate-500 dark:text-blue-200/75">
              {isEn ? 'Sign-Ins (7 Days)' : 'مرات تسجيل الدخول (7 أيام)'}
            </div>
            <div className="text-2xl font-bold text-[#1565FF] dark:text-[#60A5FA] mt-1">
              {formatNumber(totals7Days.logins, lang)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#DCEBFF]/80 dark:bg-[#05143B]/85 border border-blue-200/80 dark:border-blue-400/20 p-4">
            <div className="text-[11px] text-slate-500 dark:text-blue-200/75">
              {isEn ? 'Weekly / Total Chats' : 'محادثات الأسبوع / الإجمالي'}
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {formatNumber(totals7Days.conversations, lang)} / {formatNumber(stats.totalConversations, lang)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#DCEBFF]/80 dark:bg-[#05143B]/85 border border-blue-200/80 dark:border-blue-400/20 p-4">
            <div className="text-[11px] text-slate-500 dark:text-blue-200/75">
              {isEn ? 'AI Messages (7 Days)' : 'رسائل الذكاء الاصطناعي (7 أيام)'}
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-300 mt-1">
              {formatNumber(totals7Days.messages, lang)}
            </div>
          </div>
        </div>

        {/* 7-Day Detailed Table + Bar Visual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
          <div className="lg:col-span-7 rounded-2xl bg-[#F5F9FF] dark:bg-[#05143B]/75 border border-blue-200/80 dark:border-blue-400/20 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <TrendingUp className="w-4 h-4 text-[#2B82FF]" />
              <span>{isEn ? 'Daily Activity & Messaging Breakdown' : 'التفصيل اليومي لنشاط المنصة والرسائل'}</span>
            </div>
            <div className="space-y-2.5 tabular-nums">
              {weeklyActivity.map((day) => {
                const actionW = day.actions > 0 ? Math.max(4, Math.round((day.actions / maxWeeklyActions) * 100)) : 2;
                const msgW = day.messages > 0 ? Math.max(4, Math.round((day.messages / maxWeeklyActions) * 100)) : 2;
                return (
                  <div key={day.date} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] gap-2">
                      <span className="font-semibold text-slate-700 dark:text-blue-100">
                        {localizeDayLabel(day.date, day.label, lang)}{' '}
                        <span className="font-mono text-slate-400">({day.date})</span>
                      </span>
                      <span className="text-slate-600 dark:text-blue-200/80">
                        {isEn
                          ? `Logins: ${formatNumber(day.logins, lang)} · Chats: ${formatNumber(
                              day.conversations,
                              lang,
                            )} · Msgs: ${formatNumber(day.messages, lang)} · Actions: ${formatNumber(
                              day.actions,
                              lang,
                            )}`
                          : `دخول: ${day.logins} · محادثات: ${day.conversations} · رسائل: ${day.messages} · عمليات: ${day.actions}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="h-2 rounded-full bg-blue-100 dark:bg-[#0A2363] overflow-hidden">
                        <div className="h-full rounded-full bg-[#2B82FF]" style={{ width: `${actionW}%` }} />
                      </div>
                      <div className="h-2 rounded-full bg-emerald-100 dark:bg-[#0A2363] overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-400" style={{ width: `${msgW}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#F5F9FF] dark:bg-[#05143B]/75 border border-blue-200/80 dark:border-blue-400/20 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <Bot className="w-4 h-4 text-[#2B82FF]" />
              <span>{isEn ? 'AI Agents Performance' : 'أداء الوكلاء الذكيين'}</span>
            </div>
            <div className="space-y-3 tabular-nums">
              {agentUsage.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-[#EEF5FF] dark:bg-[#0A2363]/70 border border-blue-200/70 dark:border-blue-400/15 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white truncate">
                      {localizeAgentName(a.name, lang)}
                    </span>
                    <span className="font-bold text-[#1565FF] dark:text-[#60A5FA]">
                      {formatNumber(a.sharePct, lang)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-blue-200/75">
                    <span>
                      <MessageSquare className={`w-3 h-3 inline ${isEn ? 'mr-1' : 'ml-1'}`} />
                      {isEn
                        ? `Chats: ${formatNumber(a.conversationsCount, lang)} · Replies: ${formatNumber(
                            a.messagesCount,
                            lang,
                          )}`
                        : `محادثات: ${a.conversationsCount} · ردود: ${a.messagesCount}`}
                    </span>
                    <span className={a.status === 'active' ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-500'}>
                      {a.status === 'active'
                        ? isEn
                          ? 'Active'
                          : 'نشط'
                        : isEn
                        ? 'Paused'
                        : 'متوقف'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Embedded Course Revenues & Financial CSV Export */}
      <CourseSavingsTab
        courses={courses}
        sections={sections}
        enrollments={enrollments}
        approvals={approvals}
        lang={lang}
      />
    </div>
  );
};
