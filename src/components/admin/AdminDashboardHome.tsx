import React, { useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Bot,
  FileBarChart2,
  MessageSquare,
  Plus,
  Server,
  Settings,
  SlidersHorizontal,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import type {
  AdminDashboardPayload,
  AdminSectionId,
  AiAgentRecord,
  AppLanguage,
} from '../../types';
import {
  formatNumber,
  localizeAgentDesc,
  localizeAgentName,
  localizeDayLabel,
  localizeSystemHealthLabel,
} from '../../utils/i18n';

interface AdminDashboardHomeProps {
  data: AdminDashboardPayload;
  onNavigate: (section: AdminSectionId) => void;
  onQuickAddUser: () => void;
  onQuickCreateAgent: () => void;
  onManageAgent: (agent: AiAgentRecord) => void;
  lang?: AppLanguage;
}

export const AdminDashboardHome: React.FC<AdminDashboardHomeProps> = ({
  data,
  onNavigate,
  onQuickAddUser,
  onQuickCreateAgent,
  onManageAgent,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [activityMetric, setActivityMetric] = useState<'actions' | 'logins'>('actions');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const { stats, systemHealth, weeklyActivity, agents } = data;

  const maxWeeklyVal = useMemo(() => {
    const vals = weeklyActivity.map((d) => (activityMetric === 'actions' ? d.actions : d.logins));
    return Math.max(1, ...vals);
  }, [weeklyActivity, activityMetric]);

  const cardAlign = isEn ? 'text-left' : 'text-right';
  const ActionArrow = isEn ? ArrowUpRight : ArrowUpLeft;
  const arrowHoverTranslate = isEn
    ? 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
    : 'group-hover:-translate-x-0.5 group-hover:-translate-y-0.5';

  return (
    <div className="space-y-6">
      {/* 4 Main Statistics Cards */}
      <section aria-label={isEn ? 'Key Statistics' : 'الإحصائيات الرئيسية'} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Users */}
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className={`group ${cardAlign} rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 shadow-sm hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] transition-all cursor-pointer`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-blue-200/80 group-hover:text-blue-100/80 transition-colors">
                {isEn ? 'Total Users' : 'إجمالي المستخدمين'}
              </div>
              <div className="text-3xl font-bold text-slate-900 dark:text-white group-hover:text-white mt-1.5 tabular-nums transition-colors">
                {formatNumber(stats.totalUsers, lang)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/75 mt-1.5 tabular-nums transition-colors">
                {isEn
                  ? `Active: ${formatNumber(stats.activeUsers, lang)} · Disabled: ${formatNumber(
                      Math.max(0, stats.totalUsers - stats.activeUsers),
                      lang,
                    )}`
                  : `نشط: ${stats.activeUsers} · معطل: ${Math.max(0, stats.totalUsers - stats.activeUsers)}`}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </button>

        {/* Card 2: Total AI Agents */}
        <button
          type="button"
          onClick={() => onNavigate('agents')}
          className={`group ${cardAlign} rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 shadow-sm hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] transition-all cursor-pointer`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-blue-200/80 group-hover:text-blue-100/80 transition-colors">
                {isEn ? 'Total AI Agents' : 'إجمالي الوكلاء الذكيين'}
              </div>
              <div className="text-3xl font-bold text-slate-900 dark:text-white group-hover:text-white mt-1.5 tabular-nums transition-colors">
                {formatNumber(stats.totalAgents, lang)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/75 mt-1.5 tabular-nums transition-colors">
                {isEn
                  ? `Running: ${formatNumber(stats.activeAgents, lang)} · Paused: ${formatNumber(
                      stats.totalAgents - stats.activeAgents,
                      lang,
                    )}`
                  : `قيد التشغيل: ${stats.activeAgents} · متوقف: ${stats.totalAgents - stats.activeAgents}`}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
              <Bot className="w-5 h-5" />
            </div>
          </div>
        </button>

        {/* Card 3: Total Conversations */}
        <button
          type="button"
          onClick={() => onNavigate('conversations')}
          className={`group ${cardAlign} rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 shadow-sm hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] transition-all cursor-pointer`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-blue-200/80 group-hover:text-blue-100/80 transition-colors">
                {isEn ? 'Total Conversations' : 'إجمالي المحادثات'}
              </div>
              <div className="text-3xl font-bold text-slate-900 dark:text-white group-hover:text-white mt-1.5 tabular-nums transition-colors">
                {formatNumber(stats.totalConversations, lang)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/75 mt-1.5 tabular-nums transition-colors">
                {isEn
                  ? `Messages: ${formatNumber(stats.totalMessages, lang)} · Active: ${formatNumber(
                      stats.activeConversations,
                      lang,
                    )}`
                  : `الرسائل المسجلة: ${stats.totalMessages} · نشطة الآن: ${stats.activeConversations}`}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
              <MessageSquare className="w-5 h-5" />
            </div>
          </div>
        </button>

        {/* Card 4: System Health */}
        <button
          type="button"
          onClick={() => onNavigate('activity')}
          className={`group ${cardAlign} rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 shadow-sm hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] transition-all cursor-pointer`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-blue-200/80 group-hover:text-blue-100/80 transition-colors">
                {isEn ? 'System Health' : 'حالة النظام'}
              </div>
              <div
                className={`text-lg font-bold mt-1.5 transition-colors ${
                  systemHealth.status === 'healthy'
                    ? 'text-emerald-600 dark:text-emerald-300 group-hover:text-emerald-300'
                    : systemHealth.status === 'warning'
                    ? 'text-amber-600 dark:text-amber-300 group-hover:text-amber-300'
                    : 'text-rose-600 dark:text-rose-300 group-hover:text-rose-300'
                }`}
              >
                {localizeSystemHealthLabel(systemHealth.status, systemHealth.label, lang)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/75 mt-1.5 tabular-nums transition-colors">
                {isEn
                  ? `Storage: Connected · Errors: ${formatNumber(systemHealth.recentErrorsCount, lang)}`
                  : `التخزين: متصل · أخطاء مسجلة: ${systemHealth.recentErrorsCount}`}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 group-hover:bg-white/15 group-hover:border-white/25 flex items-center justify-center shrink-0 transition-colors">
              <Server
                className={`w-5 h-5 transition-colors ${
                  systemHealth.status === 'healthy'
                    ? 'text-emerald-600 dark:text-emerald-300 group-hover:text-emerald-300'
                    : systemHealth.status === 'warning'
                    ? 'text-amber-600 dark:text-amber-300 group-hover:text-amber-300'
                    : 'text-rose-600 dark:text-rose-300 group-hover:text-rose-300'
                }`}
              />
            </div>
          </div>
        </button>
      </section>

      {/* Quick Actions Bar */}
      <section
        aria-label={isEn ? 'Quick Shortcuts' : 'اختصارات سريعة'}
        className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isEn ? 'Quick Shortcuts' : 'اختصارات سريعة'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-blue-200/75">
                {isEn
                  ? 'Perform core administrative tasks directly from the home dashboard'
                  : 'تنفيذ العمليات الإدارية الأساسية مباشرة من الشاشة الرئيسية'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onQuickAddUser}
            className={`group ${cardAlign} rounded-2xl border border-blue-200/85 dark:border-blue-300/20 bg-[#F6FAFF] dark:bg-[#061847]/85 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] hover:-translate-y-0.5 transition-all duration-150 p-3.5 flex items-center justify-between gap-3 cursor-pointer shadow-xs`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#DCEBFF] dark:bg-blue-500/20 border border-blue-300/70 dark:border-blue-400/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <UserPlus className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-white truncate transition-colors">
                  {isEn ? 'Add User' : 'إضافة مستخدم'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/85 truncate mt-0.5 transition-colors">
                  {isEn ? 'Create trainee or admin account' : 'إنشاء حساب متدرب أو مسؤول'}
                </div>
              </div>
            </div>
            <ActionArrow
              className={`w-4 h-4 text-slate-400 dark:text-blue-200/65 group-hover:text-white ${arrowHoverTranslate} transition-all shrink-0`}
            />
          </button>

          <button
            type="button"
            onClick={onQuickCreateAgent}
            className={`group ${cardAlign} rounded-2xl border border-blue-200/85 dark:border-blue-300/20 bg-[#F6FAFF] dark:bg-[#061847]/85 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] hover:-translate-y-0.5 transition-all duration-150 p-3.5 flex items-center justify-between gap-3 cursor-pointer shadow-xs`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#DCEBFF] dark:bg-blue-500/20 border border-blue-300/70 dark:border-blue-400/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <Plus className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-white truncate transition-colors">
                  {isEn ? 'Create AI Agent' : 'إنشاء وكيل ذكي'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/85 truncate mt-0.5 transition-colors">
                  {isEn ? 'Add and customize a new agent' : 'إضافة وتخصيص وكيل جديد'}
                </div>
              </div>
            </div>
            <ActionArrow
              className={`w-4 h-4 text-slate-400 dark:text-blue-200/65 group-hover:text-white ${arrowHoverTranslate} transition-all shrink-0`}
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className={`group ${cardAlign} rounded-2xl border border-blue-200/85 dark:border-blue-300/20 bg-[#F6FAFF] dark:bg-[#061847]/85 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] hover:-translate-y-0.5 transition-all duration-150 p-3.5 flex items-center justify-between gap-3 cursor-pointer shadow-xs`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#DCEBFF] dark:bg-blue-500/20 border border-blue-300/70 dark:border-blue-400/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <FileBarChart2 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-white truncate transition-colors">
                  {isEn ? 'View Reports' : 'عرض التقارير'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/85 truncate mt-0.5 transition-colors">
                  {isEn ? 'Performance & revenue analytics' : 'تحليلات الأداء والإيرادات'}
                </div>
              </div>
            </div>
            <ActionArrow
              className={`w-4 h-4 text-slate-400 dark:text-blue-200/65 group-hover:text-white ${arrowHoverTranslate} transition-all shrink-0`}
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`group ${cardAlign} rounded-2xl border border-blue-200/85 dark:border-blue-300/20 bg-[#F6FAFF] dark:bg-[#061847]/85 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white hover:shadow-[0_16px_40px_-14px_rgba(3,16,56,0.75)] hover:-translate-y-0.5 transition-all duration-150 p-3.5 flex items-center justify-between gap-3 cursor-pointer shadow-xs`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#DCEBFF] dark:bg-blue-500/20 border border-blue-300/70 dark:border-blue-400/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <Settings className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-white truncate transition-colors">
                  {isEn ? 'System Settings' : 'إدارة إعدادات النظام'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/85 truncate mt-0.5 transition-colors">
                  {isEn ? 'Customize platform & labels' : 'تخصيص المنصة والقوائم'}
                </div>
              </div>
            </div>
            <ActionArrow
              className={`w-4 h-4 text-slate-400 dark:text-blue-200/65 group-hover:text-white ${arrowHoverTranslate} transition-all shrink-0`}
            />
          </button>
        </div>
      </section>

      {/* Analytics Overview */}
      <section aria-label={isEn ? 'Analytics Overview' : 'نظرة عامة على التحليلات'} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chart 1: Weekly User Activity */}
        <div className="lg:col-span-12 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isEn ? 'Weekly User Activity' : 'نشاط المستخدمين خلال الأسبوع'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-blue-200/75">
                {isEn
                  ? 'Live platform events logged over the last 7 days'
                  : 'أحداث المنصة الفعلية المسجلة خلال آخر 7 أيام'}
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-full bg-[#DCEBFF] dark:bg-[#05143B] border border-blue-300/70 dark:border-blue-400/20">
              <button
                type="button"
                onClick={() => setActivityMetric('actions')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-all hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                  activityMetric === 'actions'
                    ? 'bg-white dark:bg-[#103896] text-[#0E3A9E] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-blue-200/75'
                }`}
              >
                {isEn ? 'Actions' : 'العمليات'}
              </button>
              <button
                type="button"
                onClick={() => setActivityMetric('logins')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-all hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                  activityMetric === 'logins'
                    ? 'bg-white dark:bg-[#103896] text-[#0E3A9E] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-blue-200/75'
                }`}
              >
                {isEn ? 'Sign-Ins' : 'الدخول'}
              </button>
            </div>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-4 tabular-nums">
            {weeklyActivity.map((day) => {
              const val = activityMetric === 'actions' ? day.actions : day.logins;
              const pct = val > 0 ? Math.max(10, Math.round((val / maxWeeklyVal) * 100)) : 4;
              const active = hoveredDay === day.date;
              return (
                <div
                  key={day.date}
                  onMouseEnter={() => setHoveredDay(day.date)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                >
                  <span
                    className={`text-[11px] font-bold transition-colors ${
                      active || val > 0
                        ? 'text-[#1565FF] dark:text-[#60A5FA]'
                        : 'text-slate-400 dark:text-blue-200/45'
                    }`}
                  >
                    {formatNumber(val, lang)}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end">
                    <div
                      title={
                        isEn
                          ? `${day.date}: ${formatNumber(day.actions, lang)} actions · ${formatNumber(day.logins, lang)} sign-ins`
                          : `${day.date}: ${day.actions} عملية · ${day.logins} تسجيل دخول`
                      }
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        val === 0
                          ? 'bg-blue-200/60 dark:bg-blue-400/15'
                          : active
                          ? 'bg-gradient-to-t from-[#0E53D6] to-[#60A5FA] shadow-md shadow-blue-500/35'
                          : 'bg-gradient-to-t from-[#0E53D6] to-[#2B82FF]'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 dark:text-blue-100/80 whitespace-nowrap">
                    {localizeDayLabel(day.date, day.label, lang)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Row: AI Agents Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-12 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isEn ? 'AI Agents Overview' : 'نظرة عامة على الوكلاء الذكيين'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-blue-200/75">
                {isEn
                  ? 'Agent operational status and logged conversations per agent'
                  : 'حالة تشغيل الوكلاء وعدد المحادثات المسجلة لكل وكيل'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agents')}
              className="text-xs font-bold text-[#1565FF] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap"
            >
              {isEn ? 'Manage All' : 'إدارة الكل'}
            </button>
          </div>

          {agents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-blue-300/75 dark:border-blue-300/25 p-6 text-center text-xs text-slate-500 dark:text-blue-200/75">
              {isEn ? 'No AI agents added yet.' : 'لا يوجد وكلاء ذكيون مضافون حالياً.'}
            </div>
          ) : (
            <div className="space-y-3">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="rounded-2xl border border-blue-200/80 dark:border-blue-400/20 bg-[#F5F9FF]/90 dark:bg-[#061847]/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        agent.status === 'active'
                          ? 'bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Bot className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {localizeAgentName(agent.name, lang)}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-blue-200/60" aria-hidden="true">·</span>
                        <span
                          className={`text-xs font-bold ${
                            agent.status === 'active'
                              ? 'text-emerald-600 dark:text-emerald-300'
                              : 'text-amber-600 dark:text-amber-300'
                          }`}
                        >
                          {agent.status === 'active'
                            ? isEn
                              ? 'Active'
                              : 'يعمل بنشاط'
                            : isEn
                            ? 'Paused'
                            : 'متوقف مؤقتاً'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-blue-100/80 leading-relaxed line-clamp-2">
                        {localizeAgentDesc(agent.description, lang)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-blue-200/70 tabular-nums">
                        <span>
                          {isEn
                            ? `Conversations: ${formatNumber(agent.conversationsCount, lang)}`
                            : `المحادثات: ${agent.conversationsCount}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isEn
                            ? `Replies: ${formatNumber(agent.messagesCount, lang)}`
                            : `الردود: ${agent.messagesCount}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{agent.model}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onManageAgent(agent)}
                    className="min-h-[36px] px-4 py-1.5 rounded-full bg-[#DCEBFF] dark:bg-white/10 border border-blue-300/75 dark:border-blue-300/25 text-xs font-bold text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Manage Agent' : 'إدارة الوكيل'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
