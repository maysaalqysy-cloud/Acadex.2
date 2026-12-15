import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Download,
  RotateCcw,
  Search,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import type { AppLanguage, Approval, Course, Enrollment, JoinedSection } from '../types';
import {
  formatCurrencyJod,
  formatNumber,
  localizeCourseTitle,
  localizeLevel,
  localizeTrack,
} from '../utils/i18n';

interface CourseSavingsTabProps {
  courses: Course[];
  sections: JoinedSection[];
  enrollments: Enrollment[];
  approvals: Approval[];
  lang?: AppLanguage;
}

type CalcScope = 'actual' | 'enrolled_only' | 'full_capacity';
type SortField = 'grossRevenue' | 'netRevenue' | 'occupancyPct' | 'enrolledCount' | 'fee';

interface RevenueConfig {
  calcScope: CalcScope;
  instructorSharePct: number;
  operatingCostJod: number;
  adminFeePct: number;
}

const REVENUE_CONFIG_KEY = 'acadex_admin_revenue_cfg_v1';

const DEFAULT_CONFIG: RevenueConfig = {
  calcScope: 'actual',
  instructorSharePct: 30,
  operatingCostJod: 150,
  adminFeePct: 5,
};

function clampNum(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export const CourseSavingsTab: React.FC<CourseSavingsTabProps> = ({
  courses,
  sections,
  enrollments,
  approvals,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [config, setConfig] = useState<RevenueConfig>(() => {
    try {
      const raw = localStorage.getItem(REVENUE_CONFIG_KEY);
      if (!raw) return DEFAULT_CONFIG;
      const parsed = JSON.parse(raw) as Partial<RevenueConfig>;
      const validScope: CalcScope =
        parsed.calcScope === 'enrolled_only' || parsed.calcScope === 'full_capacity'
          ? parsed.calcScope
          : 'actual';
      return {
        calcScope: validScope,
        instructorSharePct: clampNum(Number(parsed.instructorSharePct), 0, 90, DEFAULT_CONFIG.instructorSharePct),
        operatingCostJod: clampNum(Number(parsed.operatingCostJod), 0, 100000, DEFAULT_CONFIG.operatingCostJod),
        adminFeePct: clampNum(Number(parsed.adminFeePct), 0, 50, DEFAULT_CONFIG.adminFeePct),
      };
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState('ALL');
  const [sortField, setSortField] = useState<SortField>('grossRevenue');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  useEffect(() => {
    try {
      localStorage.setItem(REVENUE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }, [config]);

  const trackOptions = useMemo(() => {
    const unique = Array.from(new Set(courses.map((c) => c.track_name).filter(Boolean))).sort();
    return ['ALL', ...unique];
  }, [courses]);

  const baseRows = useMemo(() => {
    return courses.map((course) => {
      const courseSections = sections.filter((s) => s.course_code === course.code);
      const sectionIds = new Set(courseSections.map((s) => s.section_id));
      const totalSeats = courseSections.reduce((sum, s) => sum + Number(s.total_seats || 0), 0);
      const availableSeats = courseSections.reduce((sum, s) => sum + Number(s.available_seats || 0), 0);
      const bookedSeats = Math.max(0, totalSeats - availableSeats);
      const occupancyPct = totalSeats > 0 ? (bookedSeats / totalSeats) * 100 : 0;

      const courseEnrollments = enrollments.filter((e) => sectionIds.has(e.section_id));
      const enrolledRevenue = courseEnrollments.reduce((sum, e) => sum + Number(e.fee_jod || 0), 0);
      const feeJod = Number(course.fee_jod || 0);
      const bookedRevenue = bookedSeats * feeJod;
      const fullCapacityRevenue = totalSeats * feeJod;
      const pendingApprovals = approvals.filter(
        (a) => a.status === 'PENDING' && sectionIds.has(a.section_id),
      );
      const pendingRevenue = pendingApprovals.reduce(
        (sum, a) => sum + Number(a.proposed_fee_jod || feeJod),
        0,
      );

      let grossRevenue = bookedRevenue;
      if (config.calcScope === 'enrolled_only') {
        grossRevenue = enrolledRevenue;
      } else if (config.calcScope === 'actual') {
        grossRevenue = Math.max(enrolledRevenue, bookedRevenue);
      } else {
        grossRevenue = fullCapacityRevenue;
      }

      return {
        course,
        sectionsCount: courseSections.length,
        totalSeats,
        bookedSeats,
        occupancyPct,
        enrolledCount: courseEnrollments.length,
        pendingCount: pendingApprovals.length,
        pendingRevenue,
        enrolledRevenue,
        bookedRevenue,
        fullCapacityRevenue,
        grossRevenue,
      };
    });
  }, [courses, sections, enrollments, approvals, config.calcScope]);

  const filteredBaseRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseRows.filter((row) => {
      if (trackFilter !== 'ALL' && row.course.track_name !== trackFilter) return false;
      if (!q) return true;
      const enTitle = localizeCourseTitle(row.course.code, row.course.title, 'en').toLowerCase();
      const enTrack = localizeTrack(row.course.track_name, 'en').toLowerCase();
      return (
        row.course.code.toLowerCase().includes(q) ||
        row.course.title.toLowerCase().includes(q) ||
        row.course.track_name.toLowerCase().includes(q) ||
        enTitle.includes(q) ||
        enTrack.includes(q)
      );
    });
  }, [baseRows, searchQuery, trackFilter]);

  const totals = useMemo(() => {
    const grossTotal = filteredBaseRows.reduce((sum, r) => sum + r.grossRevenue, 0);
    const enrolledTotal = filteredBaseRows.reduce((sum, r) => sum + r.enrolledRevenue, 0);
    const fullTotal = filteredBaseRows.reduce((sum, r) => sum + r.fullCapacityRevenue, 0);
    const pendingTotal = filteredBaseRows.reduce((sum, r) => sum + r.pendingRevenue, 0);
    const totalSeats = filteredBaseRows.reduce((sum, r) => sum + r.totalSeats, 0);
    const bookedSeats = filteredBaseRows.reduce((sum, r) => sum + r.bookedSeats, 0);
    const occupancyPct = totalSeats > 0 ? (bookedSeats / totalSeats) * 100 : 0;

    const instructorCostTotal = grossTotal * (config.instructorSharePct / 100);
    const adminFeeTotal = grossTotal * (config.adminFeePct / 100);
    const operatingTotal = grossTotal > 0 ? config.operatingCostJod : 0;
    const totalExpenses = instructorCostTotal + adminFeeTotal + operatingTotal;
    const netRevenueTotal = grossTotal - totalExpenses;
    const netMarginPct = grossTotal > 0 ? (netRevenueTotal / grossTotal) * 100 : 0;
    const expenseRatioPct = grossTotal > 0 ? (totalExpenses / grossTotal) * 100 : 0;

    return {
      grossTotal,
      enrolledTotal,
      fullTotal,
      pendingTotal,
      totalSeats,
      bookedSeats,
      occupancyPct,
      instructorCostTotal,
      adminFeeTotal,
      operatingTotal,
      totalExpenses,
      netRevenueTotal,
      netMarginPct,
      expenseRatioPct,
    };
  }, [filteredBaseRows, config]);

  const detailedRows = useMemo(() => {
    const mapped = filteredBaseRows.map((row) => {
      const sharePct = totals.grossTotal > 0 ? (row.grossRevenue / totals.grossTotal) * 100 : 0;
      const instructorCost = row.grossRevenue * (config.instructorSharePct / 100);
      const adminFee = row.grossRevenue * (config.adminFeePct / 100);
      const allocatedOpCost = totals.operatingTotal * (sharePct / 100);
      const totalCosts = instructorCost + adminFee + allocatedOpCost;
      const netRevenue = row.grossRevenue - totalCosts;

      return {
        ...row,
        sharePct,
        instructorCost,
        adminFee,
        allocatedOpCost,
        totalCosts,
        netRevenue,
      };
    });

    return mapped.sort((a, b) => {
      let diff = 0;
      if (sortField === 'grossRevenue') diff = a.grossRevenue - b.grossRevenue;
      else if (sortField === 'netRevenue') diff = a.netRevenue - b.netRevenue;
      else if (sortField === 'occupancyPct') diff = a.occupancyPct - b.occupancyPct;
      else if (sortField === 'enrolledCount') diff = a.enrolledCount - b.enrolledCount;
      else if (sortField === 'fee') diff = Number(a.course.fee_jod || 0) - Number(b.course.fee_jod || 0);
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [filteredBaseRows, totals.grossTotal, totals.operatingTotal, config.instructorSharePct, config.adminFeePct, sortField, sortDir]);

  const topContributors = useMemo(
    () =>
      [...detailedRows]
        .sort((a, b) => b.grossRevenue - a.grossRevenue)
        .slice(0, 5),
    [detailedRows],
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const handleExportCsv = () => {
    const headers = isEn
      ? [
          'Course Code',
          'Course Title',
          'Track',
          'Fee (JOD)',
          'Sections',
          'Booked Seats',
          'Total Seats',
          'Occupancy (%)',
          'Approved Enrollments',
          'Gross Revenue (JOD)',
          'Costs & Deductions (JOD)',
          'Net Revenue (JOD)',
          'Share (%)',
        ]
      : [
          'رمز الكورس',
          'اسم الكورس',
          'المسار',
          'الرسوم (د.أ)',
          'عدد الشُعب',
          'المقاعد المحجوزة',
          'إجمالي المقاعد',
          'نسبة الإشغال (%)',
          'المسجلون المعتمدون',
          'الإيراد الإجمالي (د.أ)',
          'التكاليف والاستقطاعات (د.أ)',
          'صافي الإيراد (د.أ)',
          'نسبة المساهمة (%)',
        ];
    const escapeCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = detailedRows.map((r) => [
      r.course.code,
      localizeCourseTitle(r.course.code, r.course.title, lang),
      localizeTrack(r.course.track_name, lang),
      Number(r.course.fee_jod || 0).toFixed(2),
      r.sectionsCount,
      r.bookedSeats,
      r.totalSeats,
      r.occupancyPct.toFixed(1),
      r.enrolledCount,
      r.grossRevenue.toFixed(2),
      r.totalCosts.toFixed(2),
      r.netRevenue.toFixed(2),
      r.sharePct.toFixed(1),
    ]);
    rows.push([
      'TOTAL',
      isEn ? 'Grand Total' : 'الإجمالي الكلي',
      '-',
      '-',
      detailedRows.reduce((s, r) => s + r.sectionsCount, 0),
      totals.bookedSeats,
      totals.totalSeats,
      totals.occupancyPct.toFixed(1),
      detailedRows.reduce((s, r) => s + r.enrolledCount, 0),
      totals.grossTotal.toFixed(2),
      totals.totalExpenses.toFixed(2),
      totals.netRevenueTotal.toFixed(2),
      '100.0',
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `acadex_course_revenues_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white [text-wrap:balance]">
                {isEn ? 'Course Revenue & Net Return Management' : 'إدارة وحساب الإيرادات العائدة من الكورسات'}
              </h2>
              <p className="text-xs text-blue-100/80 mt-0.5">
                {isEn
                  ? 'Live financial breakdown of gross tuition, operating costs, and net return per course'
                  : 'تحليل مالي مباشر للإيرادات الإجمالية، تكاليف التشغيل، وصافي العوائد الصافية لكل كورس'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={detailedRows.length === 0}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#EEF5FF] text-[#062266] border border-blue-300/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white disabled:opacity-45 disabled:pointer-events-none text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isEn ? 'Export CSV' : 'تصدير التقرير CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfig(DEFAULT_CONFIG);
                setSearchQuery('');
                setTrackFilter('ALL');
              }}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#EEF5FF]/90 text-[#062266] border border-blue-300/60 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? 'Reset' : 'إعادة ضبط'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 shadow-lg shadow-blue-600/30">
            <div className="text-[11px] text-blue-100/90">
              {isEn ? 'Total Calculated Revenue' : 'إجمالي الإيرادات المحسوبة'}
            </div>
            <div className="text-2xl font-bold text-white mt-1 tabular-nums">
              {formatNumber(totals.grossTotal, lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
              <span className="text-xs font-semibold">{isEn ? 'JOD' : 'د.أ'}</span>
            </div>
            <div className="text-[11px] text-blue-100/85 mt-1 tabular-nums">
              {isEn ? 'Collected (Approved)' : 'التحصيل المعتمد'}:{' '}
              {formatCurrencyJod(totals.enrolledTotal, lang, 2)}
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4">
            <div className="text-[11px] text-blue-100/80">
              {isEn ? 'Net Revenue After Costs' : 'صافي الإيرادات بعد المصاريف'}
            </div>
            <div
              className={`text-2xl font-bold mt-1 tabular-nums ${
                totals.netRevenueTotal >= 0 ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {formatNumber(totals.netRevenueTotal, lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
              <span className="text-xs font-semibold">{isEn ? 'JOD' : 'د.أ'}</span>
            </div>
            <div className="text-[11px] text-blue-200/75 mt-1 tabular-nums">
              {isEn ? 'Net Margin' : 'هامش صافي الإيراد'}:{' '}
              {formatNumber(totals.netMarginPct, lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4">
            <div className="text-[11px] text-blue-100/80">
              {isEn ? 'Total Costs & Deductions' : 'إجمالي التكاليف والاستقطاعات'}
            </div>
            <div className="text-2xl font-bold text-white mt-1 tabular-nums">
              {formatNumber(totals.totalExpenses, lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
              <span className="text-xs font-semibold">{isEn ? 'JOD' : 'د.أ'}</span>
            </div>
            <div className="text-[11px] text-blue-200/75 mt-1 tabular-nums">
              {isEn
                ? `${formatNumber(totals.expenseRatioPct, lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% of gross revenue`
                : `تمثل ${totals.expenseRatioPct.toFixed(1)}% من الإجمالي`}
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4">
            <div className="text-[11px] text-blue-100/80">
              {isEn ? 'Occupancy & Pending Revenue' : 'الإشغال والإيراد المعلق'}
            </div>
            <div className="text-2xl font-bold text-[#60A5FA] mt-1 tabular-nums">
              {formatNumber(totals.occupancyPct, lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
            </div>
            <div className="text-[11px] text-blue-200/75 mt-1 tabular-nums">
              {formatNumber(totals.bookedSeats, lang)}/{formatNumber(totals.totalSeats, lang)}{' '}
              {isEn ? 'seats' : 'مقعد'} · {isEn ? 'Pending' : 'معلق'}:{' '}
              {formatCurrencyJod(totals.pendingTotal, lang, 0)}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {isEn ? 'Revenue & Cost Calculation Model' : 'نموذج احتساب الإيرادات والتكاليف'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-blue-200/75">
                    {isEn
                      ? 'Choose the revenue basis and adjust operating ratios to compute actual net income'
                      : 'اختر أساس الاحتساب واضبط نسب التشغيل لإظهار صافي الإيراد الفعلي'}
                  </p>
                </div>
              </div>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 bg-[#DCEBFF] dark:bg-[#05143B] border border-blue-300/80 dark:border-blue-400/25 p-1 rounded-full">
              {[
                { id: 'actual' as const, label: isEn ? 'Booked Seats' : 'المقاعد المحجوزة' },
                { id: 'enrolled_only' as const, label: isEn ? 'Approved Enrollments' : 'التسجيلات المعتمدة' },
                { id: 'full_capacity' as const, label: isEn ? 'Full Capacity' : 'الطاقة الاستيعابية الكاملة' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, calcScope: opt.id }))}
                  className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                    config.calcScope === opt.id
                      ? 'bg-[#EEF5FF] dark:bg-[#103896] text-[#0E3A9E] dark:text-white border-[#2B82FF] shadow-xs hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white'
                      : 'border-transparent text-slate-600 dark:text-blue-100/80 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="rev-instructor-pct" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Instructor Share (%)' : 'حصة المدربين (%)'}
                </label>
                <input
                  id="rev-instructor-pct"
                  type="number"
                  min={0}
                  max={90}
                  step={1}
                  value={config.instructorSharePct}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      instructorSharePct: clampNum(Number(e.target.value), 0, 90, 0),
                    }))
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm font-semibold tabular-nums focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="rev-op-cost" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Operating Costs (JOD)' : 'التكاليف التشغيلية (د.أ)'}
                </label>
                <input
                  id="rev-op-cost"
                  type="number"
                  min={0}
                  step={10}
                  value={config.operatingCostJod}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      operatingCostJod: clampNum(Number(e.target.value), 0, 100000, 0),
                    }))
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm font-semibold tabular-nums focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="rev-admin-pct" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Admin Fees (%)' : 'الرسوم الإدارية (%)'}
                </label>
                <input
                  id="rev-admin-pct"
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={config.adminFeePct}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      adminFeePct: clampNum(Number(e.target.value), 0, 50, 0),
                    }))
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm font-semibold tabular-nums focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-blue-200/70 dark:border-blue-400/15 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
            <div>
              <div className="text-slate-500 dark:text-blue-200/75">
                {isEn ? 'Instructor Payouts' : 'مستحقات المدربين'}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {formatCurrencyJod(totals.instructorCostTotal, lang, 2)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-blue-200/75">
                {isEn ? 'Operating Costs' : 'التكاليف التشغيلية'}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {formatCurrencyJod(totals.operatingTotal, lang, 2)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-blue-200/75">
                {isEn ? 'Admin Fees' : 'الرسوم الإدارية'}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {formatCurrencyJod(totals.adminFeeTotal, lang, 2)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-blue-200/75">
                {isEn ? 'Max Possible Return' : 'أعلى عائد ممكن'}
              </div>
              <div className="text-sm font-bold text-[#1565FF] dark:text-[#60A5FA] mt-0.5">
                {formatCurrencyJod(totals.fullTotal, lang, 2)}
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {isEn ? 'Revenue Contribution Breakdown' : 'توزيع المساهمة في الإيرادات'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-blue-200/75">
                  {isEn
                    ? 'Top courses contributing to total academy income'
                    : 'أعلى الكورسات مساهمة في إجمالي دخل الأكاديمية'}
                </p>
              </div>
            </div>
          </div>

          {topContributors.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-blue-200/75 py-8 text-center">
              {isEn
                ? 'No matching courses to display revenue breakdown.'
                : 'لا توجد كورسات مطابقة لعرض توزيع الإيرادات.'}
            </p>
          ) : (
            <div className="space-y-3 tabular-nums">
              {topContributors.map((item) => (
                <div key={item.course.code} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-white truncate">
                      <span className={`font-mono text-[#1565FF] dark:text-[#60A5FA] ${isEn ? 'mr-1.5' : 'ml-1.5'}`}>
                        {item.course.code}
                      </span>
                      {localizeCourseTitle(item.course.code, item.course.title, lang)}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
                      {formatCurrencyJod(item.grossRevenue, lang, 0)} ·{' '}
                      {formatNumber(item.sharePct, lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#CFE2FF] dark:bg-[#04112E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0E53D6] via-[#2B82FF] to-[#60A5FA] transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(2, item.sharePct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {isEn ? 'Detailed Course Revenue Ledger' : 'سجل الإيرادات التفصيلي لكل كورس'}
          </h3>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className={`w-3.5 h-3.5 text-slate-400 dark:text-blue-200/70 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                  isEn ? 'left-3' : 'right-3'
                }`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isEn ? 'Search by code or title...' : 'بحث بالرمز أو الكورس...'}
                aria-label={isEn ? 'Search course revenues' : 'بحث في إيرادات الكورسات'}
                className={`w-48 sm:w-56 min-h-[38px] py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#EEF5FF] dark:bg-[#0A2363] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF] ${
                  isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
                }`}
              />
            </div>

            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value)}
              aria-label={isEn ? 'Filter by track' : 'تصفية حسب المسار'}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#EEF5FF] dark:bg-[#0A2363] text-xs text-slate-800 dark:text-blue-100 focus:outline-none focus:border-[#2B82FF]"
            >
              <option value="ALL">{isEn ? 'All Tracks' : 'جميع المسارات'}</option>
              {trackOptions
                .filter((t) => t !== 'ALL')
                .map((track) => (
                  <option key={track} value={track}>
                    {localizeTrack(track, lang)}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className={`w-full text-xs whitespace-nowrap ${isEn ? 'text-left' : 'text-right'}`}>
              <thead className="bg-[#DCEBFF] dark:bg-[#05143B]/90 text-slate-700 dark:text-blue-200 border-b border-blue-300/70 dark:border-blue-400/20">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Training Course' : 'الكورس التدريبي'}</th>
                  <th className="px-4 py-3.5 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('fee')}
                      className="inline-flex items-center gap-1 hover:text-[#1565FF] dark:hover:text-white cursor-pointer"
                    >
                      <span>{isEn ? 'Fee (JOD)' : 'الرسوم (د.أ)'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Sections' : 'الشُعب'}</th>
                  <th className="px-4 py-3.5 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('occupancyPct')}
                      className="inline-flex items-center gap-1 hover:text-[#1565FF] dark:hover:text-white cursor-pointer"
                    >
                      <span>{isEn ? 'Occupancy' : 'الإشغال'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('enrolledCount')}
                      className="inline-flex items-center gap-1 hover:text-[#1565FF] dark:hover:text-white cursor-pointer"
                    >
                      <span>{isEn ? 'Approved / Pending' : 'المعتمد / المعلق'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('grossRevenue')}
                      className="inline-flex items-center gap-1 hover:text-[#1565FF] dark:hover:text-white cursor-pointer"
                    >
                      <span>{isEn ? 'Gross Revenue (JOD)' : 'الإيراد الإجمالي (د.أ)'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Costs (JOD)' : 'التكاليف (د.أ)'}</th>
                  <th className="px-4 py-3.5 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('netRevenue')}
                      className="inline-flex items-center gap-1 hover:text-[#1565FF] dark:hover:text-white cursor-pointer"
                    >
                      <span>{isEn ? 'Net Revenue (JOD)' : 'صافي الإيراد (د.أ)'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Share' : 'المساهمة'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-200/70 dark:divide-blue-400/15 tabular-nums">
                {detailedRows.map((row) => (
                  <tr
                    key={row.course.code}
                    className="hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        <span className={`font-mono font-bold text-[#1565FF] dark:text-[#60A5FA] ${isEn ? 'mr-2' : 'ml-2'}`}>
                          {row.course.code}
                        </span>
                        {localizeCourseTitle(row.course.code, row.course.title, lang)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-blue-200/70 mt-0.5">
                        {localizeTrack(row.course.track_name, lang)} · {localizeLevel(row.course.level, lang)}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatNumber(row.course.fee_jod || 0, lang, { maximumFractionDigits: 0 })}</td>
                    <td className="px-4 py-3">{formatNumber(row.sectionsCount, lang)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 dark:text-white">
                        {formatNumber(row.bookedSeats, lang)} / {formatNumber(row.totalSeats, lang)}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-blue-200/70">
                        {formatNumber(row.occupancyPct, lang, { maximumFractionDigits: 0 })}%
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {formatNumber(row.enrolledCount, lang)} {isEn ? 'approved' : 'معتمد'} ·{' '}
                      {formatNumber(row.pendingCount, lang)} {isEn ? 'pending' : 'معلق'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {formatNumber(row.grossRevenue, lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-blue-200/80">
                      {formatNumber(row.totalCosts, lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td
                      className={`px-4 py-3 font-bold ${
                        row.netRevenue >= 0
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : 'text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {formatNumber(row.netRevenue, lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1565FF] dark:text-[#60A5FA]">
                      {formatNumber(row.sharePct, lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                    </td>
                  </tr>
                ))}
                {detailedRows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500 dark:text-blue-200/70">
                      {isEn
                        ? 'No courses match your current search criteria.'
                        : 'لا توجد كورسات مطابقة لمعايير البحث الحالية.'}
                    </td>
                  </tr>
                )}
              </tbody>
              {detailedRows.length > 0 && (
                <tfoot className="bg-[#DCEBFF]/80 dark:bg-[#05143B]/80 border-t border-blue-300/70 dark:border-blue-400/20 font-bold tabular-nums">
                  <tr>
                    <td className="px-4 py-3.5 text-slate-900 dark:text-white" colSpan={3}>
                      {isEn
                        ? `Grand Total (${formatNumber(detailedRows.length, lang)} courses)`
                        : `الإجمالي الكلي (${detailedRows.length} كورسات)`}
                    </td>
                    <td className="px-4 py-3.5 text-slate-800 dark:text-white">
                      {formatNumber(totals.bookedSeats, lang)} / {formatNumber(totals.totalSeats, lang)} (
                      {formatNumber(totals.occupancyPct, lang, { maximumFractionDigits: 0 })}%)
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 dark:text-blue-100">
                      {formatNumber(detailedRows.reduce((s, r) => s + r.enrolledCount, 0), lang)}{' '}
                      {isEn ? 'approved' : 'معتمد'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-900 dark:text-white">
                      {formatCurrencyJod(totals.grossTotal, lang, 2)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 dark:text-blue-100">
                      {formatCurrencyJod(totals.totalExpenses, lang, 2)}
                    </td>
                    <td
                      className={`px-4 py-3.5 ${
                        totals.netRevenueTotal >= 0
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : 'text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {formatCurrencyJod(totals.netRevenueTotal, lang, 2)}
                    </td>
                    <td className="px-4 py-3.5 text-[#1565FF] dark:text-[#60A5FA]">100.0%</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
