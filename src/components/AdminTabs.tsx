import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileDown,
  MessageSquare,
  Pencil,
  Settings,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AcademySettings,
  AppLanguage,
  Approval,
  Enrollment,
  JoinedSection,
  MenuLabels,
  Student,
} from '../types';
import {
  formatCurrencyJod,
  formatDateTime,
  formatNumber,
  formatTextNumbers,
  localizeApprovalSummary,
  localizeLevel,
  localizePaymentStatus,
  localizeSectionName,
  localizeServerMessage,
  localizeStudentCategory,
  localizeStudentLabel,
  localizeTrack,
} from '../utils/i18n';

interface StudentsTabProps {
  students: Student[];
  onUpdateStudent: (
    code: string,
    payload: Record<string, unknown>,
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  lang?: AppLanguage;
}

export const StudentsTab: React.FC<StudentsTabProps> = ({
  students,
  onUpdateStudent,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [selectedCode, setSelectedCode] = useState(students[0]?.student_code || 'STU-101');
  const current = students.find((s) => s.student_code === selectedCode) || students[0];

  const [cat, setCat] = useState(current?.student_category || 'متدرب منتظم');
  const [track, setTrack] = useState(current?.track_or_major || '');
  const [goal, setGoal] = useState(current?.course_goal || '');
  const [payStatus, setPayStatus] = useState(current?.payment_status || '');
  const [attRate, setAttRate] = useState(current?.attendance_rate ?? 90);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeCode = current?.student_code || selectedCode;

  useEffect(() => {
    if (current) {
      setCat(current.student_category || 'متدرب منتظم');
      setTrack(current.track_or_major || '');
      setGoal(current.course_goal || '');
      setPayStatus(current.payment_status || '');
      setAttRate(current.attendance_rate ?? 90);
    }
  }, [selectedCode, current?.student_code]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    const safeAttRate = Math.min(100, Math.max(0, Number.isFinite(attRate) ? Math.round(attRate) : 0));
    setAttRate(safeAttRate);
    const res = await onUpdateStudent(current.student_code, {
      student_category: cat,
      track_or_major: track,
      course_goal: goal,
      payment_status: payStatus,
      attendance_rate: safeAttRate,
    });
    setFeedback(
      res.ok
        ? localizeServerMessage(res.message, lang) ||
            (isEn ? 'Trainee record updated.' : 'تم تحديث بيانات المتدرب.')
        : localizeServerMessage(res.error, lang) ||
            (isEn ? 'Unable to update trainee record.' : 'تعذر التحديث.'),
    );
    setTimeout(() => setFeedback(null), 3500);
  };

  const avgAttendance =
    students.length > 0
      ? Math.round(students.reduce((sum, s) => sum + Number(s.attendance_rate || 0), 0) / students.length)
      : 0;
  const enrolledCount = students.filter((s) => Boolean(s.enrolled_section_id)).length;

  return (
    <div className="space-y-6">
      {/* Deep Cobalt Header Banner + Highlighted Center Activity Tile */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {isEn ? 'Trainee Profiles & Status' : 'ملفات المتدربين وحالاتهم'}
              </h2>
              <p className="text-xs text-blue-100/80 mt-0.5">
                {isEn
                  ? 'Review and update trainee attendance, engagement, and academic standing'
                  : 'استعراض وتحديث بيانات الالتزام والحالة الأكاديمية للمتدربين'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Total Trainees' : 'إجمالي المتدربين'}
              </div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">
                {formatNumber(students.length, lang)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5 text-[#60A5FA]" />
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 flex items-center justify-between gap-3 shadow-lg shadow-blue-600/35">
            <div>
              <div className="text-[11px] text-blue-100/90">
                {isEn ? 'Average Progress' : 'متوسط الإنجاز'}
              </div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">
                {formatNumber(avgAttendance, lang)}%
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-[#0D52D6] flex items-center justify-center shrink-0">
              <Activity className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Enrolled in Sections' : 'المسجلون في شُعب'}
              </div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">
                {formatNumber(enrolledCount, lang)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <UserCheck className="w-4.5 h-4.5 text-emerald-300" />
            </div>
          </div>
        </div>
      </section>

      {/* Sapphire Glass Students Data Table */}
      <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs whitespace-nowrap`}>
            <thead className="bg-[#DCEBFF] dark:bg-[#05143B]/90 text-slate-700 dark:text-blue-200 border-b border-blue-300/70 dark:border-blue-400/20">
              <tr>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Code' : 'الكود'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Name' : 'الاسم'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Academic Major' : 'التخصص الأكاديمي'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Category' : 'الفئة'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Training Level' : 'المستوى التدريبي'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Attendance Goal' : 'نسبة الالتزام'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Registration Status' : 'حالة التسجيل'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Progress (%)' : 'الإنجاز (%)'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Assignments' : 'الواجبات'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Enrolled Section' : 'الشعبة المسجلة'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-200/70 dark:divide-blue-400/15 tabular-nums">
              {students.map((s) => (
                <tr key={s.student_code} className="hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-[#1565FF] dark:text-[#60A5FA]">
                    {s.student_code}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {localizeStudentLabel(s.display_label, lang)}
                  </td>
                  <td className="px-4 py-3">{localizeTrack(s.academic_track, lang)}</td>
                  <td className="px-4 py-3">{localizeStudentCategory(s.student_category, lang)}</td>
                  <td className="px-4 py-3">{localizeLevel(s.track_or_major, lang)}</td>
                  <td className="px-4 py-3">{formatTextNumbers(s.course_goal, lang)}</td>
                  <td className="px-4 py-3">{localizePaymentStatus(s.payment_status, lang)}</td>
                  <td className="px-4 py-3 font-semibold text-[#1565FF] dark:text-[#60A5FA]">
                    {formatNumber(s.attendance_rate, lang)}%
                  </td>
                  <td className="px-4 py-3">
                    {formatNumber(s.completed_assignments, lang)}/{formatNumber(s.total_assignments, lang)}
                  </td>
                  <td className="px-4 py-3">
                    {s.enrolled_section_id ? `#${formatNumber(s.enrolled_section_id, lang)}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sapphire Glass Edit Student Form */}
      {students.length > 0 && (
        <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isEn ? 'Edit Trainee Record' : 'تعديل بيانات متدرب'}
            </h3>
            <div className="w-full sm:w-64">
              <select
                value={activeCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                aria-label={isEn ? 'Select Trainee' : 'اختر المتدرب'}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm font-mono focus:outline-none focus:border-[#2B82FF]"
              >
                {students.map((s) => (
                  <option key={s.student_code} value={s.student_code}>
                    {s.student_code} — {localizeStudentLabel(s.display_label, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Category' : 'الفئة'}
                </label>
                <select
                  value={cat}
                  onChange={(e) => setCat(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
                >
                  {['متدرب منتظم', 'متدرب جديد', 'مسار مهني'].map((c) => (
                    <option key={c} value={c}>
                      {localizeStudentCategory(c, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Training Level' : 'المستوى التدريبي'}
                </label>
                <input
                  type="text"
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Attendance Commitment' : 'نسبة الالتزام بالحضور'}
                </label>
                <input
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm tabular-nums focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Registration Status' : 'حالة التسجيل'}
                </label>
                <input
                  type="text"
                  value={payStatus}
                  onChange={(e) => setPayStatus(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Progress (%)' : 'نسبة الإنجاز (%)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={attRate}
                  onChange={(e) => setAttRate(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm tabular-nums focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
            </div>

            {feedback && (
              <div className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                {feedback}
              </div>
            )}

            <button
              type="submit"
              className="min-h-[42px] px-6 py-2 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-sm font-bold transition-all duration-150 cursor-pointer shadow-sm"
            >
              {isEn ? 'Save Trainee Changes' : 'حفظ تعديلات المتدرب'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

interface ApprovalsTabProps {
  approvals: Approval[];
  enrollments: Enrollment[];
  sections?: JoinedSection[];
  students?: Student[];
  onApprove: (id: number) => Promise<{ ok: boolean; error?: string; receipt_pdf?: string }>;
  onReject: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteApproval?: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteEnrollment?: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onUpdateEnrollment?: (
    id: number,
    payload: Record<string, unknown>,
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  lang?: AppLanguage;
}

export const ApprovalsTab: React.FC<ApprovalsTabProps> = ({
  approvals,
  enrollments,
  sections = [],
  students = [],
  onApprove,
  onReject,
  onDeleteApproval,
  onDeleteEnrollment,
  onUpdateEnrollment,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [banner, setBanner] = useState<{ type: 'ok' | 'err' | 'warn'; text: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [editingEnr, setEditingEnr] = useState<Enrollment | null>(null);
  const [editStudentCode, setEditStudentCode] = useState('');
  const [editSectionId, setEditSectionId] = useState<number>(0);
  const [editFeeJod, setEditFeeJod] = useState<string>('0');
  const [editCreatedAt, setEditCreatedAt] = useState('');
  const [editReceiptContent, setEditReceiptContent] = useState('');
  const [savingReceipt, setSavingReceipt] = useState(false);
  const [receiptEditError, setReceiptEditError] = useState<string | null>(null);

  const openReceiptEditor = (enr: Enrollment) => {
    setEditingEnr(enr);
    setEditStudentCode(enr.student_code);
    setEditSectionId(enr.section_id);
    setEditFeeJod(String(enr.fee_jod));
    setEditCreatedAt(enr.created_at);
    setEditReceiptContent(enr.receipt_content || '');
    setReceiptEditError(null);
  };

  const handleSaveReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnr || !onUpdateEnrollment) return;
    const parsedFee = Number(editFeeJod);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      setReceiptEditError(isEn ? 'Please enter a valid fee amount.' : 'يرجى إدخال قيمة رسوم صالحة.');
      return;
    }
    if (!editStudentCode.trim()) {
      setReceiptEditError(isEn ? 'Please enter a trainee code.' : 'يرجى إدخال كود المتدرب.');
      return;
    }
    setSavingReceipt(true);
    setReceiptEditError(null);
    const res = await onUpdateEnrollment(editingEnr.enrollment_id, {
      student_code: editStudentCode.trim(),
      section_id: editSectionId,
      fee_jod: parsedFee,
      created_at: editCreatedAt.trim() || editingEnr.created_at,
      receipt_content: editReceiptContent,
    });
    setSavingReceipt(false);
    if (res.ok) {
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn
            ? `Receipt #${formatNumber(editingEnr.enrollment_id, lang)} updated successfully.`
            : `تم تحديث الإيصال #${editingEnr.enrollment_id} بنجاح.`),
      });
      setEditingEnr(null);
    } else {
      setReceiptEditError(
        localizeServerMessage(res.error, lang) ||
          (isEn ? 'Unable to save receipt changes.' : 'تعذر حفظ تعديلات الإيصال.'),
      );
    }
  };

  const handleApprove = async (id: number) => {
    const res = await onApprove(id);
    if (res.ok) {
      setBanner({
        type: 'ok',
        text: isEn
          ? `Request #${formatNumber(id, lang)} approved and PDF receipt generated successfully.`
          : `تم اعتماد الطلب #${id} وتوليد إيصال PDF بنجاح.`,
      });
    } else {
      setBanner({
        type: 'err',
        text: localizeServerMessage(res.error, lang) || (isEn ? 'Action failed.' : 'تعذر التنفيذ.'),
      });
    }
  };

  const handleReject = async (id: number) => {
    const res = await onReject(id);
    if (res.ok) {
      setBanner({
        type: 'warn',
        text: isEn ? `Request #${formatNumber(id, lang)} rejected.` : `تم رفض الطلب #${id}.`,
      });
    } else {
      setBanner({
        type: 'err',
        text: localizeServerMessage(res.error, lang) || (isEn ? 'Unable to reject request.' : 'تعذر رفض الطلب.'),
      });
    }
  };

  const pendingCount = approvals.filter((a) => a.status === 'PENDING').length;
  const approvedCount = approvals.filter((a) => a.status === 'APPROVED').length;
  const rejectedCount = approvals.filter((a) => a.status === 'REJECTED').length;
  const filteredApprovals =
    statusFilter === 'ALL' ? approvals : approvals.filter((a) => a.status === statusFilter);

  return (
    <div className="space-y-6">
      {/* Deep Cobalt Header + Highlighted KPI Summary Tiles */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
            <FileCheck2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {isEn ? 'Enrollment Approvals & Official Receipts' : 'اعتماد طلبات التسجيل وإصدار الإيصالات'}
            </h2>
            <p className="text-xs text-blue-100/80 mt-0.5">
              {isEn
                ? 'Review enrollment requests submitted via the smart assistant and approve them to reserve seats and issue receipts'
                : 'مراجعة طلبات التسجيل المرفوعة من المساعد الذكي واعتمادها لحجز المقعد وإصدار الإيصال'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Pending Approval' : 'بانتظار الاعتماد'}
              </div>
              <div className="text-xl font-bold text-amber-300 mt-0.5 tabular-nums">
                {formatNumber(pendingCount, lang)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Clock className="w-4.5 h-4.5 text-amber-300" />
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 flex items-center justify-between gap-3 shadow-lg shadow-blue-600/35">
            <div>
              <div className="text-[11px] text-blue-100/90">
                {isEn ? 'Approved' : 'تم اعتمادها'}
              </div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">
                {formatNumber(approvedCount, lang)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-[#0D52D6] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4.5 h-4.5" />
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Issued Receipts' : 'الإيصالات الصادرة'}
              </div>
              <div className="text-xl font-bold text-[#60A5FA] mt-0.5 tabular-nums">
                {formatNumber(enrollments.length, lang)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <FileDown className="w-4.5 h-4.5 text-[#60A5FA]" />
            </div>
          </div>
        </div>
      </section>

      {banner && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm border ${
            banner.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : banner.type === 'warn'
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
              : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 rounded-full bg-[#DCEBFF] dark:bg-[#05143B] border border-blue-300/75 dark:border-blue-400/25">
          {[
            {
              id: 'ALL' as const,
              label: isEn
                ? `All Saved Requests (${formatNumber(approvals.length, lang)})`
                : `جميع الطلبات المحفوظة (${approvals.length})`,
            },
            {
              id: 'PENDING' as const,
              label: isEn
                ? `Pending (${formatNumber(pendingCount, lang)})`
                : `بانتظار الاعتماد (${pendingCount})`,
            },
            {
              id: 'APPROVED' as const,
              label: isEn
                ? `Approved (${formatNumber(approvedCount, lang)})`
                : `معتمدة (${approvedCount})`,
            },
            {
              id: 'REJECTED' as const,
              label: isEn
                ? `Rejected (${formatNumber(rejectedCount, lang)})`
                : `مرفوضة (${rejectedCount})`,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`min-h-[32px] px-3.5 py-1 rounded-full text-xs font-bold tabular-nums border cursor-pointer transition-all ${
                statusFilter === item.id
                  ? 'bg-[#EEF5FF] dark:bg-[#103896] text-[#0E3A9E] dark:text-white border-[#2B82FF] shadow-xs hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white'
                  : 'border-transparent text-slate-600 dark:text-blue-100/80 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-blue-200/75">
          {isEn
            ? 'All user-submitted requests are automatically saved'
            : 'جميع الطلبات المرسلة من المستخدمين محفوظة تلقائياً'}
        </span>
      </div>

      {/* Grouped Sapphire Approvals List */}
      {filteredApprovals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-[#E5F0FF]/90 dark:bg-[#0A2363]/75 backdrop-blur-md px-5 py-7 text-sm text-slate-600 dark:text-blue-100/80 text-center">
          {approvals.length === 0
            ? isEn
              ? 'No approval requests yet. Requests will appear here once submitted by trainees or the AI assistant.'
              : 'لا توجد طلبات موافقة حالياً. ستظهر الطلبات هنا فور رفعها من المستخدمين أو المساعد الذكي.'
            : isEn
            ? 'No requests match the selected filter.'
            : 'لا توجد طلبات مطابقة للتصفية المحددة.'}
        </div>
      ) : (
        <div className="divide-y divide-blue-200/70 dark:divide-blue-400/15 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl shadow-sm overflow-hidden">
          {filteredApprovals.map((row) => (
            <div
              key={row.approval_id}
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#DCEBFF]/50 dark:hover:bg-white/5 transition-colors"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    row.status === 'APPROVED'
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : row.status === 'REJECTED'
                      ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300'
                      : 'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {row.status === 'APPROVED' && <CheckCircle2 className="w-5 h-5" />}
                  {row.status === 'REJECTED' && <XCircle className="w-5 h-5" />}
                  {row.status === 'PENDING' && <Clock className="w-5 h-5" />}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-blue-200/75 tabular-nums">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {isEn ? `Request #${formatNumber(row.approval_id, lang)}` : `طلب #${row.approval_id}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#1565FF] dark:text-[#60A5FA]">
                      {row.student_code}
                    </span>
                    {row.submitted_by && row.submitted_by !== row.student_code && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600 dark:text-blue-200/85">
                          {isEn ? `Submitted by: ${row.submitted_by}` : `مرسل من: ${row.submitted_by}`}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    {row.status === 'APPROVED' && (
                      <span className="text-emerald-600 dark:text-emerald-300 font-semibold">
                        {isEn ? 'Approved' : 'معتمد'}
                      </span>
                    )}
                    {row.status === 'REJECTED' && (
                      <span className="text-rose-600 dark:text-rose-300 font-semibold">
                        {isEn ? 'Rejected' : 'مرفوض'}
                      </span>
                    )}
                    {row.status === 'PENDING' && (
                      <span className="text-amber-600 dark:text-amber-300 font-semibold">
                        {isEn ? 'Pending Approval' : 'بانتظار الاعتماد'}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {localizeApprovalSummary(row.summary_ar, lang)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-blue-200/75 tabular-nums">
                    {isEn
                      ? `Proposed Fee: ${formatCurrencyJod(row.proposed_fee_jod, lang)} · Section #${formatNumber(row.section_id, lang)} · ${formatDateTime(row.created_at, lang)}`
                      : `الرسوم المقترحة: ${row.proposed_fee_jod} د.أ · الشعبة #${row.section_id} · ${row.created_at}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {row.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleApprove(row.approval_id)}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-bold transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Approve' : 'اعتماد'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(row.approval_id)}
                      className="min-h-[40px] px-4 py-2 rounded-full border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Reject' : 'رفض'}</span>
                    </button>
                  </>
                )}
                {onDeleteApproval && (
                  <button
                    type="button"
                    onClick={() => onDeleteApproval(row.approval_id)}
                    title={isEn ? 'Delete request' : 'حذف الطلب'}
                    aria-label={isEn ? `Delete request #${row.approval_id}` : `حذف الطلب #${row.approval_id}`}
                    className="w-9 h-9 rounded-full border border-rose-300/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approved Enrollments & PDF Receipts Table */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {isEn ? 'Approved Enrollments & Receipts (PDF)' : 'سجل التسجيلات المعتمدة والإيصالات (PDF)'}
        </h3>
        <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs whitespace-nowrap`}>
              <thead className="bg-[#DCEBFF] dark:bg-[#05143B]/90 text-slate-700 dark:text-blue-200 border-b border-blue-300/70 dark:border-blue-400/20">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Enrollment #' : 'رقم التسجيل'}</th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Approval #' : 'رقم الموافقة'}</th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Trainee' : 'المتدرب'}</th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Section' : 'الشعبة'}</th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Fee (JOD)' : 'الرسوم (د.أ)'}</th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Date' : 'التاريخ'}</th>
                  <th className="px-4 py-3.5 font-semibold">{isEn ? 'Receipt' : 'الإيصال'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-200/70 dark:divide-blue-400/15 tabular-nums">
                {enrollments.map((enr) => (
                  <tr key={enr.enrollment_id} className="hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 font-mono font-semibold">
                      #{formatNumber(enr.enrollment_id, lang)}
                    </td>
                    <td className="px-4 py-3 font-mono">#{formatNumber(enr.approval_id, lang)}</td>
                    <td className="px-4 py-3 font-mono font-bold text-[#1565FF] dark:text-[#60A5FA]">
                      {enr.student_code}
                    </td>
                    <td className="px-4 py-3">#{formatNumber(enr.section_id, lang)}</td>
                    <td className="px-4 py-3 font-semibold">{formatNumber(enr.fee_jod, lang)}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-blue-200/70 font-mono">
                      {formatDateTime(enr.created_at, lang)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {onUpdateEnrollment && (
                          <button
                            type="button"
                            onClick={() => openReceiptEditor(enr)}
                            title={isEn ? 'Edit receipt' : 'تحرير الإيصال'}
                            aria-label={
                              isEn ? `Edit receipt #${enr.enrollment_id}` : `تحرير الإيصال #${enr.enrollment_id}`
                            }
                            className="w-8 h-8 rounded-full border border-blue-300/80 dark:border-blue-400/30 bg-[#DCEBFF]/70 dark:bg-[#061847] text-[#1565FF] dark:text-[#60A5FA] hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onDeleteEnrollment && (
                          <button
                            type="button"
                            onClick={() => onDeleteEnrollment(enr.enrollment_id)}
                            title={isEn ? 'Delete enrollment' : 'حذف التسجيل'}
                            aria-label={
                              isEn
                                ? `Delete enrollment #${enr.enrollment_id}`
                                : `حذف التسجيل #${enr.enrollment_id}`
                            }
                            className="w-8 h-8 rounded-full border border-rose-300/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {enrollments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-7 text-center text-slate-500 dark:text-blue-200/70">
                      {isEn ? 'No approved enrollments yet.' : 'لا توجد تسجيلات معتمدة حتى الآن.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Receipt & Enrollment Editor Modal */}
      {editingEnr && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-receipt-modal-title"
        >
          <form
            onSubmit={handleSaveReceipt}
            className={`w-full max-w-lg rounded-3xl border border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF] dark:bg-[#071D52] p-5 sm:p-6 shadow-2xl space-y-4 ${
              isEn ? 'text-left' : 'text-right'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#2B82FF] text-white flex items-center justify-center shrink-0">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h4 id="edit-receipt-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                    {isEn
                      ? `Edit Receipt #${formatNumber(editingEnr.enrollment_id, lang)}`
                      : `تحرير الإيصال #${editingEnr.enrollment_id}`}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-blue-200/75">
                    {isEn
                      ? 'Update enrollment details and downloadable PDF receipt content'
                      : 'تعديل بيانات التسجيل ومحتوى إيصال PDF القابل للتحميل'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEnr(null)}
                aria-label={isEn ? 'Close' : 'إغلاق'}
                className="w-8 h-8 rounded-full bg-blue-100/70 dark:bg-white/10 hover:bg-blue-200 dark:hover:bg-white/20 text-slate-700 dark:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Issue Date' : 'تاريخ الإصدار'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={editCreatedAt}
                  onChange={(e) => setEditCreatedAt(e.target.value)}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white font-mono text-left focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Trainee Code' : 'كود المتدرب'}
                </label>
                {students.length > 0 ? (
                  <select
                    value={editStudentCode}
                    onChange={(e) => setEditStudentCode(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#2B82FF]"
                  >
                    {!students.some((s) => s.student_code === editStudentCode) && (
                      <option value={editStudentCode}>{editStudentCode}</option>
                    )}
                    {students.map((s) => (
                      <option key={s.student_code} value={s.student_code}>
                        {s.student_code} — {localizeStudentLabel(s.display_label, lang)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={editStudentCode}
                    onChange={(e) => setEditStudentCode(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#2B82FF]"
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Section' : 'الشعبة'}
                </label>
                {sections.length > 0 ? (
                  <select
                    value={editSectionId}
                    onChange={(e) => setEditSectionId(Number(e.target.value))}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                  >
                    {!sections.some((s) => s.section_id === editSectionId) && (
                      <option value={editSectionId}>#{formatNumber(editSectionId, lang)}</option>
                    )}
                    {sections.map((s) => (
                      <option key={s.section_id} value={s.section_id}>
                        #{formatNumber(s.section_id, lang)} · {s.course_code} ({localizeSectionName(s.section_name, lang)})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    value={editSectionId}
                    onChange={(e) => setEditSectionId(Number(e.target.value))}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#2B82FF]"
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Fee (JOD)' : 'الرسوم (د.أ)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={editFeeJod}
                  onChange={(e) => setEditFeeJod(e.target.value)}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {isEn ? 'PDF File Content (empty by default)' : 'محتوى ملف PDF (فارغ افتراضياً)'}
                  </label>
                  {editReceiptContent.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => setEditReceiptContent('')}
                      className="text-[11px] font-semibold text-rose-600 dark:text-rose-300 hover:underline cursor-pointer"
                    >
                      {isEn ? 'Clear content' : 'تفريغ الملف'}
                    </button>
                  )}
                </div>
                <textarea
                  rows={5}
                  value={editReceiptContent}
                  onChange={(e) => setEditReceiptContent(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Leave blank to download an empty PDF, or type the content to print inside the receipt...'
                      : 'اتركه فارغاً لتحميل ملف PDF فارغ، أو اكتب هنا المحتوى الذي تريد طباعته داخل الملف...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
            </div>

            {receiptEditError && (
              <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {receiptEditError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingEnr(null)}
                className="min-h-[40px] px-4 py-2 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#061847] text-slate-700 dark:text-blue-100 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-semibold transition-all cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                disabled={savingReceipt}
                className="min-h-[40px] px-5 py-2 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white disabled:opacity-50 disabled:pointer-events-none text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                {savingReceipt
                  ? isEn
                    ? 'Saving...'
                    : 'جاري الحفظ...'
                  : isEn
                  ? 'Save & Update Receipt'
                  : 'حفظ وتحديث الإيصال'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

interface SettingsTabProps {
  settings: AcademySettings;
  onSaveSettings: (payload: { academy_policy: string; menu_labels: MenuLabels }) => Promise<void>;
  lang?: AppLanguage;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onSaveSettings,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [policy, setPolicy] = useState(settings.academy_policy);
  const [labels, setLabels] = useState<MenuLabels>(settings.menu_labels);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    setPolicy(settings.academy_policy);
    setLabels(settings.menu_labels);
  }, [settings.academy_policy, settings.menu_labels]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({ academy_policy: policy, menu_labels: labels });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  const labelFields: Array<{
    key: keyof MenuLabels;
    title: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'admin_chat',
      title: isEn ? 'Admin Chat Tab Label' : 'اسم تبويب شات المسؤول',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    {
      key: 'tab3',
      title: isEn ? 'Courses & Sections Tab Label' : 'اسم تبويب الدورات والشُعب',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      key: 'tab_plan',
      title: isEn ? 'My Courses & Requests Tab Label' : 'اسم تبويب دوراتي والطلبات',
      icon: <ClipboardList className="w-4 h-4" />,
    },
    {
      key: 'tab2',
      title: isEn ? 'Trainees Tab Label' : 'اسم تبويب ملفات المتدربين',
      icon: <Users className="w-4 h-4" />,
    },
    {
      key: 'tab4',
      title: isEn ? 'Approvals Tab Label' : 'اسم تبويب الموافقات',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      key: 'tab5',
      title: isEn ? 'Settings Tab Label' : 'اسم تبويب الإعدادات',
      icon: <SlidersHorizontal className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Deep Cobalt Header Card */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {isEn ? 'Menu Labels & Academy Policy' : 'تعديل أسماء القوائم وسياسة الأكاديمية'}
          </h2>
          <p className="text-xs text-blue-100/80 mt-0.5">
            {isEn
              ? 'Customize instructions passed to the AI assistant and platform navigation labels'
              : 'تخصيص التوجيهات المرسلة للمساعد الذكي وعناوين تبويبات المنصة'}
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-sm"
      >
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-blue-200">
            {isEn ? 'Academy Policy (passed to AI assistant)' : 'سياسة الأكاديمية (تُمرر للمساعد الذكي)'}
          </label>
          <textarea
            rows={3}
            value={policy}
            onChange={(e) => setPolicy(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
          />
        </div>

        {/* Grouped Menu Label Rows */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-blue-200">
            {isEn ? 'Customize Tab Titles' : 'تخصيص عناوين التبويبات'}
          </div>
          <div className="rounded-2xl border border-blue-300/75 dark:border-blue-400/20 divide-y divide-blue-200/70 dark:divide-blue-400/15 bg-[#DCEBFF]/80 dark:bg-[#071A4B]/75 overflow-hidden">
            {labelFields.map((field) => (
              <div
                key={field.key}
                className="p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    {field.icon}
                  </div>
                  <label className="text-xs font-semibold text-slate-800 dark:text-white">
                    {field.title}
                  </label>
                </div>
                <input
                  type="text"
                  value={labels[field.key]}
                  onChange={(e) => setLabels({ ...labels, [field.key]: e.target.value })}
                  className="w-full sm:w-56 min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#081C4D] text-sm focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
            ))}
          </div>
        </div>

        {savedMsg && (
          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
            {isEn ? 'Menus and academy policy updated successfully.' : 'تم تحديث القوائم والسياسة بنجاح.'}
          </div>
        )}

        <button
          type="submit"
          className="min-h-[44px] px-7 py-2 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-sm font-bold transition-all duration-150 cursor-pointer shadow-md"
        >
          {isEn ? 'Save Academy Settings' : 'حفظ إعدادات الأكاديمية'}
        </button>
      </form>
    </div>
  );
};
