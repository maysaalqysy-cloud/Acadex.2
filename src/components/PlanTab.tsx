import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  FileDown,
  GraduationCap,
  Heart,
  PlusCircle,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { AppLanguage, Approval, Course, Enrollment, JoinedSection, Student } from '../types';
import {
  formatCurrencyJod,
  formatDateTime,
  formatNumber,
  localizeApprovalSummary,
  localizeCourseTitle,
  localizeLevel,
  localizeServerMessage,
} from '../utils/i18n';

interface PlanTabProps {
  courses?: Course[];
  savedCourses?: string[];
  onToggleSaveCourse?: (code: string) => Promise<void>;
  students: Student[];
  sections?: JoinedSection[];
  approvals: Approval[];
  enrollments: Enrollment[];
  selectedStudentCode?: string;
  onChangeStudentCode?: (code: string) => void;
  onSubmitApproval?: (payload: {
    student_code: string;
    section_id: number;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteApproval?: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteEnrollment?: (id: number) => Promise<{ ok: boolean; error?: string }>;
  lang?: AppLanguage;
}

type PlanSectionKey = 'saved' | 'enrolled' | 'requests' | 'new_request';

function renderStatusLabel(status: Approval['status'], isEn: boolean) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-300 font-semibold">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{isEn ? 'Approved' : 'معتمد'}</span>
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-300 font-semibold">
        <XCircle className="w-3.5 h-3.5" />
        <span>{isEn ? 'Rejected' : 'مرفوض'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300 font-semibold">
      <Clock className="w-3.5 h-3.5" />
      <span>{isEn ? 'Pending Review' : 'قيد المراجعة'}</span>
    </span>
  );
}

export const PlanTab: React.FC<PlanTabProps> = ({
  courses = [],
  savedCourses = [],
  onToggleSaveCourse,
  students,
  sections = [],
  approvals,
  enrollments,
  selectedStudentCode,
  onSubmitApproval,
  onDeleteApproval,
  onDeleteEnrollment,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const selectedCode = selectedStudentCode || students[0]?.student_code || 'STU-101';

  const [activeSection, setActiveSection] = useState<PlanSectionKey>('saved');
  const [targetSectionId, setTargetSectionId] = useState<number>(() => sections[0]?.section_id ?? 0);
  const [requestNote, setRequestNote] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqFeedback, setReqFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const effectiveSectionId = sections.some((s) => s.section_id === targetSectionId)
    ? targetSectionId
    : (sections[0]?.section_id ?? 0);

  const stuApprovals = approvals.filter((a) => a.student_code === selectedCode);
  const stuEnrollments = enrollments.filter((e) => e.student_code === selectedCode);

  const submitRequest = async (sectionId: number, noteText: string = '') => {
    if (!onSubmitApproval) return;
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      setReqFeedback({
        type: 'err',
        text: isEn
          ? 'No training sections are currently available for enrollment.'
          : 'لا توجد شُعب تدريبية متاحة للتقديم حالياً.',
      });
      return;
    }
    setReqFeedback(null);
    setSubmittingReq(true);
    const res = await onSubmitApproval({
      student_code: selectedCode,
      section_id: sectionId,
      note: noteText,
    });
    setSubmittingReq(false);
    if (res.ok) {
      setRequestNote('');
      setReqFeedback({
        type: 'ok',
        text: res.message
          ? localizeServerMessage(res.message, lang)
          : isEn
          ? 'Enrollment request submitted to administration.'
          : 'تم إرسال طلب التسجيل إلى الإدارة بنجاح.',
      });
    } else {
      setReqFeedback({
        type: 'err',
        text: res.error
          ? localizeServerMessage(res.error, lang)
          : isEn
          ? 'Unable to submit request.'
          : 'تعذر إرسال الطلب.',
      });
    }
  };

  const handleSubmitNewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitRequest(effectiveSectionId, requestNote);
  };

  const focusRows: Array<{
    key: PlanSectionKey;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'saved',
      title: isEn ? 'Saved Courses' : 'الدورات المحفوظة',
      subtitle: isEn
        ? `${formatNumber(savedCourses.length, lang)} saved course(s) until removed`
        : `${savedCourses.length} دورة محفوظة حتى حذفها`,
      icon: <Heart className="w-5 h-5" />,
    },
    {
      key: 'enrolled',
      title: isEn ? 'Approved & Enrolled Courses' : 'الدورات المسجلة والمعتمدة',
      subtitle: isEn
        ? `${formatNumber(stuEnrollments.length, lang)} approved course(s) with PDF receipt`
        : `${stuEnrollments.length} دورة معتمدة بإيصال PDF`,
      icon: <GraduationCap className="w-5 h-5" />,
    },
    {
      key: 'requests',
      title: isEn ? 'Submitted Enrollment Requests' : 'طلبات التسجيل المرفوعة',
      subtitle: isEn
        ? `${formatNumber(stuApprovals.length, lang)} request(s) sent to administration`
        : `${stuApprovals.length} طلب مرسل للإدارة`,
      icon: <ClipboardList className="w-5 h-5" />,
    },
    {
      key: 'new_request',
      title: isEn ? 'Submit New Enrollment Request' : 'تقديم طلب تسجيل جديد',
      subtitle: isEn
        ? 'Select a section and send your request directly to admin'
        : 'اختر الشعبة وأرسل طلبك للإدارة مباشرة',
      icon: <PlusCircle className="w-5 h-5" />,
    },
  ];

  const handleContinueAction = () => {
    if (activeSection !== 'new_request') {
      setActiveSection('new_request');
      return;
    }
    void submitRequest(effectiveSectionId, requestNote);
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="rounded-[32px] bg-gradient-to-b from-[#DCEBFF] via-[#E8F2FF] to-[#D2E5FF] dark:from-[#082C7D] dark:via-[#04184A] dark:to-[#020B24] border border-blue-300/80 dark:border-blue-400/25 p-5 sm:p-8 shadow-[0_24px_60px_-14px_rgba(14,83,214,0.25)] dark:shadow-[0_28px_72px_-16px_rgba(2,8,28,0.85)] space-y-6">
        {/* Centered Header */}
        <header className="text-center pt-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
            {isEn ? 'My Courses & Learning Path' : 'دوراتي ومساري التدريبي'}
          </h2>
        </header>

        {/* 4 Signature Pill-Capsule Rows */}
        <div className="space-y-3">
          {focusRows.map((row) => {
            const isActive = activeSection === row.key;
            return (
              <div key={row.key} className="space-y-3">
                <button
                  type="button"
                  onClick={() => setActiveSection(row.key)}
                  className={`group w-full min-h-[68px] px-3 sm:px-4 py-2.5 rounded-full border flex items-center justify-between gap-3.5 transition-all duration-150 cursor-pointer ${
                    isEn ? 'text-left' : 'text-right'
                  } ${
                    isActive
                      ? 'bg-[#DCEBFF] dark:bg-[#103896] border-[#2B82FF] dark:border-blue-300/60 shadow-sm hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35'
                      : 'bg-[#EEF5FF]/85 dark:bg-[#061847]/85 border-blue-300/70 dark:border-blue-300/20 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#C8DFFF] text-[#0E3A9E] dark:bg-[#1A49B8] dark:text-white group-hover:bg-white/15 group-hover:text-white'
                          : 'bg-[#D6E5FA] text-[#0E43B5] dark:bg-[#0D2C7A] dark:text-blue-200 group-hover:bg-white/15 group-hover:text-white'
                      }`}
                    >
                      {row.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-white truncate transition-colors">
                        {row.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/90 truncate tabular-nums transition-colors">
                        {row.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className={`text-slate-500 dark:text-blue-200/80 group-hover:text-white shrink-0 transition-colors ${isEn ? 'pr-2' : 'pl-2'}`}>
                    {isActive ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : isEn ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {/* Active Panel Content */}
                {isActive && (
                  <div className="px-2 sm:px-3 py-1 space-y-2.5">
                    {row.key === 'saved' && (
                      <>
                        {savedCourses.length === 0 ? (
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                            {isEn
                              ? 'No saved courses yet. Tap the heart icon on any course to keep it here until you remove it.'
                              : 'لا توجد دورات محفوظة حالياً. اضغط على أيقونة القلب على أي دورة لحفظها هنا حتى تحذفها.'}
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {savedCourses.map((code) => {
                              const course = courses.find((c) => c.code === code);
                              const matchingSection =
                                sections.find((s) => s.course_code === code && s.available_seats > 0) ||
                                sections.find((s) => s.course_code === code);
                              if (!course) return null;
                              return (
                                <div
                                  key={code}
                                  className="py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                      {localizeCourseTitle(course.code, course.title, lang)}
                                    </div>
                                    <div className="text-xs text-slate-600 dark:text-blue-200/75 truncate tabular-nums">
                                      {course.code} · {localizeLevel(course.level, lang)} · {formatCurrencyJod(course.fee_jod, lang, 0)}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {onSubmitApproval && matchingSection && (
                                      <button
                                        type="button"
                                        disabled={submittingReq}
                                        onClick={() => submitRequest(matchingSection.section_id)}
                                        className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#EEF5FF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                                      >
                                        <Send className="w-3 h-3" />
                                        <span>{isEn ? 'Enroll' : 'تسجيل'}</span>
                                      </button>
                                    )}
                                    {onToggleSaveCourse && (
                                      <button
                                        type="button"
                                        onClick={() => onToggleSaveCourse(course.code)}
                                        aria-label={isEn ? `Remove ${course.code} from saved` : `حذف ${course.code} من المحفوظات`}
                                        title={isEn ? 'Remove' : 'حذف'}
                                        className="w-8 h-8 rounded-full text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {row.key === 'enrolled' && (
                      <>
                        {stuEnrollments.length === 0 ? (
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                            {isEn
                              ? 'No finalized course enrollments for this trainee yet.'
                              : 'لا توجد دورات معتمدة نهائياً لهذا المتدرب حتى الآن.'}
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {stuEnrollments.map((enr) => {
                              const sec = sections.find((s) => s.section_id === enr.section_id);
                              return (
                                <div
                                  key={enr.enrollment_id}
                                  className="py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                      {sec
                                        ? `${sec.course_code} · ${localizeCourseTitle(sec.course_code, sec.course_title, lang)}`
                                        : isEn
                                        ? `Section #${formatNumber(enr.section_id, lang)}`
                                        : `شعبة #${enr.section_id}`}
                                    </div>
                                    <div className="text-xs text-slate-600 dark:text-blue-200/75 truncate tabular-nums">
                                      {isEn
                                        ? `Enrollment #${formatNumber(enr.enrollment_id, lang)} · ${formatCurrencyJod(enr.fee_jod, lang)} · ${formatDateTime(enr.created_at, lang)}`
                                        : `تسجيل #${enr.enrollment_id} · ${enr.fee_jod} د.أ · ${enr.created_at}`}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <a
                                      href={enr.receipt_path}
                                      download
                                      className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#EEF5FF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap"
                                    >
                                      <FileDown className="w-3.5 h-3.5" />
                                      <span>{isEn ? 'PDF Receipt' : 'الإيصال PDF'}</span>
                                    </a>
                                    {onDeleteEnrollment && (
                                      <button
                                        type="button"
                                        onClick={() => onDeleteEnrollment(enr.enrollment_id)}
                                        aria-label={isEn ? `Delete enrollment #${enr.enrollment_id}` : `حذف التسجيل #${enr.enrollment_id}`}
                                        title={isEn ? 'Remove' : 'حذف'}
                                        className="w-8 h-8 rounded-full text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {row.key === 'requests' && (
                      <>
                        {stuApprovals.length === 0 ? (
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                            {isEn
                              ? 'No enrollment requests have been submitted for this code yet.'
                              : 'لا توجد طلبات تسجيل مرفوعة لهذا الكود حالياً.'}
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {stuApprovals.map((a) => (
                              <div
                                key={a.approval_id}
                                className="py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                    {localizeApprovalSummary(a.summary_ar, lang)}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-blue-200/75 tabular-nums">
                                    <span>
                                      {isEn
                                        ? `Request #${formatNumber(a.approval_id, lang)}`
                                        : `طلب #${a.approval_id}`}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>{formatCurrencyJod(a.proposed_fee_jod, lang)}</span>
                                    <span aria-hidden="true">·</span>
                                    {renderStatusLabel(a.status, isEn)}
                                  </div>
                                </div>
                                {onDeleteApproval && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteApproval(a.approval_id)}
                                    aria-label={isEn ? `Delete request #${a.approval_id}` : `حذف الطلب #${a.approval_id}`}
                                    title={isEn ? 'Delete request' : 'حذف الطلب'}
                                    className="w-8 h-8 rounded-full text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center shrink-0 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {row.key === 'new_request' && onSubmitApproval && (
                      sections.length > 0 ? (
                        <form onSubmit={handleSubmitNewRequest} className="space-y-3 py-1">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label htmlFor="plan-section-select" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                                {isEn ? 'Course & Training Section' : 'الدورة والشعبة التدريبية'}
                              </label>
                              <select
                                id="plan-section-select"
                                value={effectiveSectionId}
                                onChange={(e) => setTargetSectionId(Number(e.target.value))}
                                className="w-full min-h-[42px] px-3.5 py-2 rounded-full border border-blue-400/45 dark:border-blue-300/25 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                              >
                                {sections.map((sec) => (
                                  <option
                                    key={sec.section_id}
                                    value={sec.section_id}
                                    className="bg-[#E8F2FF] dark:bg-[#04184A] text-slate-900 dark:text-white"
                                  >
                                    #{formatNumber(sec.section_id, lang)} · {sec.course_code}{' '}
                                    {localizeCourseTitle(sec.course_code, sec.course_title, lang)} (
                                    {formatCurrencyJod(sec.fee_jod, lang, 0)})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label htmlFor="plan-request-note" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                                {isEn ? 'Note for Administration (Optional)' : 'ملاحظة للإدارة (اختياري)'}
                              </label>
                              <input
                                id="plan-request-note"
                                type="text"
                                value={requestNote}
                                onChange={(e) => setRequestNote(e.target.value)}
                                placeholder={
                                  isEn ? 'e.g. Prefer evening section' : 'مثال: أفضّل الشعبة المسائية'
                                }
                                className="w-full min-h-[42px] px-4 py-2 rounded-full border border-blue-400/45 dark:border-blue-300/25 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-blue-200/50 focus:outline-none focus:border-[#2B82FF]"
                              />
                            </div>
                          </div>
                        </form>
                      ) : (
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                          {isEn
                            ? 'No training sections are currently available.'
                            : 'لا توجد شُعب تدريبية متاحة حالياً للتقديم.'}
                        </p>
                      )
                    )}

                    {reqFeedback && (
                      <p
                        className={`px-1 py-1 text-xs sm:text-sm font-medium ${
                          reqFeedback.type === 'ok'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-red-700 dark:text-red-300'
                        }`}
                      >
                        {reqFeedback.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Primary CTA */}
        <div className="pt-2">
          <button
            type="button"
            disabled={submittingReq || (activeSection === 'new_request' && effectiveSectionId <= 0)}
            onClick={handleContinueAction}
            className="w-full min-h-[52px] px-6 py-3 rounded-full bg-[#EEF5FF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-sm sm:text-base font-bold shadow-lg shadow-blue-900/15 dark:shadow-black/40 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            {activeSection === 'new_request'
              ? submittingReq
                ? isEn
                  ? 'Submitting Request...'
                  : 'جاري إرسال الطلب...'
                : isEn
                ? 'Submit Request to Administration'
                : 'إرسال الطلب للإدارة'
              : isEn
              ? 'Continue to Request Enrollment'
              : 'متابعة لتقديم طلب تسجيل'}
          </button>
        </div>
      </div>
    </div>
  );
};
