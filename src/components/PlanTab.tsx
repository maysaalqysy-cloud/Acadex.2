import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileDown,
  GraduationCap,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { Approval, Enrollment, Student } from '../types';

interface PlanTabProps {
  students: Student[];
  approvals: Approval[];
  enrollments: Enrollment[];
}

function renderStatusLabel(status: Approval['status']) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>معتمد</span>
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold">
        <XCircle className="w-3.5 h-3.5" />
        <span>مرفوض</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300 font-semibold">
      <Clock className="w-3.5 h-3.5" />
      <span>قيد المراجعة</span>
    </span>
  );
}

export const PlanTab: React.FC<PlanTabProps> = ({ students, approvals, enrollments }) => {
  const [selectedCode, setSelectedCode] = useState(students[0]?.student_code || 'STU-101');
  const codes = Array.from(new Set(['STU-101', 'STU-102', 'STU-103', ...students.map((s) => s.student_code)]));

  const stuInfo = students.find((s) => s.student_code === selectedCode);
  const stuApprovals = approvals.filter((a) => a.student_code === selectedCode);
  const stuEnrollments = enrollments.filter((e) => e.student_code === selectedCode);

  const chartPoints = useMemo(() => {
    const attendance = Math.min(100, Math.max(0, Number(stuInfo?.attendance_rate ?? 0)));
    const totalAssign = Math.max(1, Number(stuInfo?.total_assignments ?? 1));
    const completedAssignPct = Math.min(
      100,
      Math.round(((stuInfo?.completed_assignments ?? 0) / totalAssign) * 100),
    );
    const approvedCount = stuApprovals.filter((a) => a.status === 'APPROVED').length;
    const pendingCount = stuApprovals.filter((a) => a.status === 'PENDING').length;
    const totalReqs = Math.max(1, stuApprovals.length);

    return [
      { label: 'الإنجاز', value: `${attendance}%`, pct: attendance },
      {
        label: 'الواجبات',
        value: `${stuInfo?.completed_assignments ?? 0}/${stuInfo?.total_assignments ?? 0}`,
        pct: completedAssignPct,
      },
      {
        label: 'المعتمدة',
        value: `${approvedCount}`,
        pct: stuApprovals.length > 0 ? Math.round((approvedCount / totalReqs) * 100) : 20,
      },
      {
        label: 'المراجعة',
        value: `${pendingCount}`,
        pct: stuApprovals.length > 0 ? Math.round((pendingCount / totalReqs) * 100) : 15,
      },
      {
        label: 'التسجيلات',
        value: `${stuEnrollments.length}`,
        pct: Math.min(100, Math.max(18, stuEnrollments.length * 35)),
      },
    ];
  }, [stuInfo, stuApprovals, stuEnrollments]);

  const svgCurve = useMemo(() => {
    const w = 440;
    const h = 110;
    const padX = 28;
    const padY = 18;
    const stepX = (w - padX * 2) / Math.max(1, chartPoints.length - 1);
    const pts = chartPoints.map((pt, idx) => ({
      x: padX + idx * stepX,
      y: h - padY - ((Math.max(8, pt.pct) / 100) * (h - padY * 2)),
      ...pt,
    }));

    let lineD = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cx = (prev.x + curr.x) / 2;
      lineD += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    const areaD = `${lineD} L ${pts[pts.length - 1].x} ${h} L ${pts[0].x} ${h} Z`;
    const peakIndex = pts.reduce((best, p, i, arr) => (p.pct >= arr[best].pct ? i : best), 0);
    return { w, h, pts, lineD, areaD, peak: pts[peakIndex] };
  }, [chartPoints]);

  const attendancePct = Math.min(100, Math.max(0, Number(stuInfo?.attendance_rate ?? 90)));
  const ringCircumference = 2 * Math.PI * 34;

  return (
    <div className="space-y-6">
      {/* Top Profile Hero Card + 3 Glowing Report Rings (FitRise Style) */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-7 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] border-2 border-blue-200/40 flex items-center justify-center shrink-0 shadow-lg shadow-blue-600/40">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  {stuInfo?.display_label || 'ملف المتدرب الأكاديمي'}
                </h2>
                <span className="font-mono text-xs text-[#60A5FA] font-semibold">
                  {selectedCode}
                </span>
              </div>
              <p className="text-xs text-blue-100/80 mt-0.5">
                {stuInfo?.academic_track || 'متابعة دوراتي وحالة طلبات التسجيل'} · {stuInfo?.student_category || 'متدرب'}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-56">
            <label htmlFor="plan-student-select" className="block text-[11px] font-medium text-blue-100/75 mb-1">
              كود المتدرب
            </label>
            <select
              id="plan-student-select"
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="w-full min-h-[42px] px-4 py-2 rounded-full border border-blue-300/35 bg-[#1B68FF] text-white text-sm font-mono font-semibold focus:outline-none focus:border-white [&>option]:text-slate-900 shadow-md shadow-blue-600/35"
            >
              {codes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3 Circular Stat Rings (Center Highlighted Glowing Ring matching FitRise Screen 8) */}
        {stuInfo && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 items-center">
            {/* Left Ring: Attendance Goal */}
            <div className="rounded-3xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-center gap-4">
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="6" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference * (1 - 0.88)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-sm font-bold text-white tabular-nums">
                    {stuInfo.course_goal || '94%'}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-blue-200/75">الالتزام بالحضور</div>
                <div className="text-sm font-bold text-white mt-0.5">{stuInfo.track_or_major || 'متوسط'}</div>
              </div>
            </div>

            {/* Center Highlighted Solid Glowing Blue Circle */}
            <div className="rounded-3xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 flex items-center justify-center gap-4 shadow-[0_14px_34px_-6px_rgba(29,111,255,0.65)]">
              <div className="w-20 h-20 rounded-full bg-white/15 border border-white/30 flex flex-col items-center justify-center shrink-0">
                <span className="text-[10px] text-blue-100">الإنجاز</span>
                <span className="text-xl font-bold text-white tabular-nums">{attendancePct}%</span>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-blue-100/85">الأداء العام</div>
                <div className="text-sm font-bold text-white mt-0.5 tabular-nums">
                  {stuInfo.completed_assignments}/{stuInfo.total_assignments} واجب
                </div>
              </div>
            </div>

            {/* Right Ring: Registration Status */}
            <div className="rounded-3xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-center gap-4">
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="6" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference * 0.12}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs font-bold text-emerald-300">نشط</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-blue-200/75">حالة التسجيل</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {stuInfo.payment_status || 'منتظم'}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Tracker Curve Chart + 2-Up Activity Tiles (Matching FitRise Bottom Row Screen 8 & Screen 5) */}
      {stuInfo && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-3xl border border-blue-200/80 dark:border-blue-300/25 bg-white/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-blue-200/75">
                  مؤشر التقدم الأكاديمي (Tracker)
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {stuInfo.attendance_rate}%
                  </span>
                  <span className="text-xs font-semibold text-[#1565FF] dark:text-[#60A5FA]">
                    {svgCurve.peak.label}: {svgCurve.peak.value}
                  </span>
                </div>
              </div>
              <div className="text-xs text-slate-500 dark:text-blue-200/75 tabular-nums">
                {stuInfo.completed_assignments} من {stuInfo.total_assignments} واجب مكتمل
              </div>
            </div>

            {/* Smooth Blue Bezier Curve with Highlighted Column */}
            <div className="w-full overflow-hidden">
              <svg viewBox={`0 0 ${svgCurve.w} ${svgCurve.h + 24}`} className="w-full h-40">
                <defs>
                  <linearGradient id="cobaltAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2B82FF" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#0E53D6" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="cobaltPeakCol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#1D6FFF" stopOpacity="0.06" />
                  </linearGradient>
                </defs>

                {/* Highlighted Vertical Band under Peak */}
                <rect
                  x={svgCurve.peak.x - 18}
                  y={svgCurve.peak.y}
                  width="36"
                  height={svgCurve.h - svgCurve.peak.y}
                  rx="10"
                  fill="url(#cobaltPeakCol)"
                />

                {/* Area & Curve */}
                <path d={svgCurve.areaD} fill="url(#cobaltAreaFill)" />
                <path
                  d={svgCurve.lineD}
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* Points & Axis Labels */}
                {svgCurve.pts.map((pt) => {
                  const isPeak = pt.label === svgCurve.peak.label;
                  return (
                    <g key={pt.label}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isPeak ? 6 : 4}
                        fill={isPeak ? '#FFFFFF' : '#60A5FA'}
                        stroke="#1D6FFF"
                        strokeWidth={isPeak ? 3 : 2}
                      />
                      <text
                        x={pt.x}
                        y={svgCurve.h + 16}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-blue-200/75 text-[10px]"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 2-Up Daily Activity Cards (1 Glowing Cobalt Tile + 1 Frosted Sapphire Tile) */}
          <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#2B82FF] to-[#0E53D6] border border-blue-300/35 p-5 flex items-center justify-between gap-3 text-white shadow-lg shadow-blue-600/30">
              <div>
                <div className="text-xs text-blue-100/85">طلبات التسجيل</div>
                <div className="text-2xl font-bold mt-1 tabular-nums">{stuApprovals.length}</div>
                <div className="text-[11px] text-blue-100 mt-0.5 tabular-nums">مرفوعة للمراجعة</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-white text-[#0E53D6] flex items-center justify-center shrink-0 shadow-sm">
                <ClipboardCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="rounded-3xl border border-blue-200/80 dark:border-blue-300/25 bg-white/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 flex items-center justify-between gap-3 shadow-sm">
              <div>
                <div className="text-xs text-slate-500 dark:text-blue-200/75">الدورات المعتمدة</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {stuEnrollments.length}
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                  جاهزة بإيصالات PDF
                </div>
              </div>
              <div className="w-11 h-11 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Submitted Approval Requests */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">طلبات التسجيل المرفوعة</h3>
        {stuApprovals.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-white/85 dark:bg-[#0A2363]/75 backdrop-blur-md px-5 py-6 text-sm text-slate-600 dark:text-blue-100/80">
            لا توجد طلبات تسجيل مرفوعة لهذا الكود حالياً. يمكنك طلب التسجيل عبر المساعد الذكي في التبويب الأول.
          </div>
        ) : (
          <div className="rounded-3xl border border-blue-200/80 dark:border-blue-300/25 bg-white/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs whitespace-nowrap">
                <thead className="bg-blue-50/90 dark:bg-[#05143B]/90 text-slate-600 dark:text-blue-200 border-b border-blue-200/70 dark:border-blue-400/20">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold">رقم الطلب</th>
                    <th className="px-4 py-3.5 font-semibold">النوع</th>
                    <th className="px-4 py-3.5 font-semibold">الشعبة</th>
                    <th className="px-4 py-3.5 font-semibold">الرسوم (د.أ)</th>
                    <th className="px-4 py-3.5 font-semibold">الملخص</th>
                    <th className="px-4 py-3.5 font-semibold">الحالة</th>
                    <th className="px-4 py-3.5 font-semibold">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-100/80 dark:divide-blue-400/15 tabular-nums">
                  {stuApprovals.map((a) => (
                    <tr key={a.approval_id} className="hover:bg-blue-50/60 dark:hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 font-mono font-semibold text-[#1565FF] dark:text-[#60A5FA]">
                        #{a.approval_id}
                      </td>
                      <td className="px-4 py-3">{a.request_type}</td>
                      <td className="px-4 py-3">#{a.section_id}</td>
                      <td className="px-4 py-3 font-semibold">{a.proposed_fee_jod}</td>
                      <td className="px-4 py-3 max-w-md truncate">{a.summary_ar}</td>
                      <td className="px-4 py-3">{renderStatusLabel(a.status)}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-blue-200/70 font-mono">{a.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Approved Enrollments */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">الدورات المسجلة والمعتمدة</h3>
        {stuEnrollments.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-white/85 dark:bg-[#0A2363]/75 backdrop-blur-md px-5 py-6 text-sm text-slate-600 dark:text-blue-100/80">
            لا توجد دورات معتمدة نهائياً لهذا المتدرب حتى الآن.
          </div>
        ) : (
          <div className="rounded-3xl border border-blue-200/80 dark:border-blue-300/25 bg-white/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs whitespace-nowrap">
                <thead className="bg-blue-50/90 dark:bg-[#05143B]/90 text-slate-600 dark:text-blue-200 border-b border-blue-200/70 dark:border-blue-400/20">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold">رقم التسجيل</th>
                    <th className="px-4 py-3.5 font-semibold">رقم الشعبة</th>
                    <th className="px-4 py-3.5 font-semibold">الرسوم (د.أ)</th>
                    <th className="px-4 py-3.5 font-semibold">تاريخ الاعتماد</th>
                    <th className="px-4 py-3.5 font-semibold">الإيصال الرسمي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-100/80 dark:divide-blue-400/15 tabular-nums">
                  {stuEnrollments.map((enr) => (
                    <tr key={enr.enrollment_id} className="hover:bg-blue-50/60 dark:hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 font-mono font-semibold text-[#1565FF] dark:text-[#60A5FA]">
                        #{enr.enrollment_id}
                      </td>
                      <td className="px-4 py-3">#{enr.section_id}</td>
                      <td className="px-4 py-3 font-semibold">{enr.fee_jod}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-blue-200/70 font-mono">{enr.created_at}</td>
                      <td className="px-4 py-3">
                        <a
                          href={enr.receipt_path}
                          download
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white font-semibold hover:brightness-110 transition-all shadow-sm"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>تحميل الإيصال PDF</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
