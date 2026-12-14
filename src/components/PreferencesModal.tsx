import React, { useState } from 'react';
import {
  Clock,
  Info,
  KeyRound,
  MapPin,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type { AcademySettings } from '../types';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
  settings: AcademySettings;
  selectedGov: string;
  onChangeGov: (gov: string) => void;
  studyMode: string;
  onChangeStudyMode: (mode: string) => void;
  needCertificate: boolean;
  onToggleCertificate: (val: boolean) => void;
  needInstallment: boolean;
  onToggleInstallment: (val: boolean) => void;
  hasLaptop: boolean;
  onToggleLaptop: (val: boolean) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onUpdateAcademyName: (name: string) => Promise<void>;
  onResetDb: () => Promise<void>;
  sidebarNotice: string;
}

const GOVERNORATES = ['عمّان', 'إربد', 'الزرقاء', 'العقبة', 'الكرك', 'أونلاين (عن بُعد)'];
const STUDY_MODES = ['مسائي', 'صباحي', 'نهاية الأسبوع'];

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  open,
  onClose,
  isAdmin,
  settings,
  selectedGov,
  onChangeGov,
  studyMode,
  onChangeStudyMode,
  needCertificate,
  onToggleCertificate,
  needInstallment,
  onToggleInstallment,
  hasLaptop,
  onToggleLaptop,
  isDark,
  onToggleTheme,
  onUpdateAcademyName,
  onResetDb,
  sidebarNotice,
}) => {
  const [academyNameDraft, setAcademyNameDraft] = useState(settings.academy_name);
  const [expandedPref, setExpandedPref] = useState<'gov' | 'mode' | 'opts' | 'admin' | null>(null);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#020A1E]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#F8FBFF] dark:bg-gradient-to-b dark:from-[#103896] dark:to-[#0B286E] border border-blue-200/80 dark:border-blue-300/25 p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-blue-200/60 dark:border-blue-400/20">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              التفضيلات والإعدادات
            </h2>
            <p className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
              إعدادات الفرع، الفترة التدريبية، المظهر، ومعلومات الدعم
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="w-9 h-9 rounded-full border border-blue-200 dark:border-blue-400/25 bg-white dark:bg-white/10 text-slate-600 dark:text-blue-100 hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preferences Grouped List */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">التفضيلات والإعدادات</h3>
          <div className="rounded-3xl bg-white dark:bg-[#0A1F55]/85 border border-blue-200/80 dark:border-blue-400/20 divide-y divide-blue-100 dark:divide-blue-400/15 shadow-sm overflow-hidden">
            {/* Row 1: Branch / Governorate */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedPref(expandedPref === 'gov' ? null : 'gov')}
                className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-blue-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">الفرع / المحافظة</div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                      الاختيار الحالي: {selectedGov}
                    </div>
                  </div>
                </div>
              </button>
              {expandedPref === 'gov' && (
                <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2">
                  {GOVERNORATES.map((gov) => (
                    <button
                      key={gov}
                      type="button"
                      onClick={() => onChangeGov(gov)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedGov === gov
                          ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] border-blue-300/40 text-white'
                          : 'bg-slate-50 dark:bg-[#05143B] border-blue-200 dark:border-blue-400/20 text-slate-700 dark:text-blue-100'
                      }`}
                    >
                      {gov}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Row 2: Study Mode */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedPref(expandedPref === 'mode' ? null : 'mode')}
                className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-blue-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">الفترة التدريبية</div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                      الفترة المفضلة: {studyMode}
                    </div>
                  </div>
                </div>
              </button>
              {expandedPref === 'mode' && (
                <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2">
                  {STUDY_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeStudyMode(mode)}
                      className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        studyMode === mode
                          ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] border-blue-300/40 text-white'
                          : 'bg-slate-50 dark:bg-[#05143B] border-blue-200 dark:border-blue-400/20 text-slate-700 dark:text-blue-100'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Row 3: Additional Course Preferences */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedPref(expandedPref === 'opts' ? null : 'opts')}
                className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-blue-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">خيارات الدورة الإضافية</div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                      الشهادة المعتمدة · تقسيط الرسوم · توفر اللابتوب
                    </div>
                  </div>
                </div>
              </button>
              {expandedPref === 'opts' && (
                <div className="px-4 pb-4 pt-1 flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={needCertificate}
                      onChange={(e) => onToggleCertificate(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>شهادة إتمام معتمدة</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={needInstallment}
                      onChange={(e) => onToggleInstallment(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>تقسيط رسوم الدورة</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={hasLaptop}
                      onChange={(e) => onToggleLaptop(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>لدي جهاز لابتوب للتدريب</span>
                  </label>
                </div>
              )}
            </div>

            {/* Row 4: Theme Switcher */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-blue-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">مظهر المنصة</div>
                  <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                    المظهر الحالي: {isDark ? 'الأزرق الليلي' : 'الوضع الفاتح'}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-white/15 text-xs font-semibold text-[#1565FF] dark:text-white">تبديل</span>
            </button>

            {/* Row 5 (Admin Only): Quick Academy Control */}
            {isAdmin && (
              <div>
                <button
                  type="button"
                  onClick={() => setExpandedPref(expandedPref === 'admin' ? null : 'admin')}
                  className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-blue-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">تحكم الإدارة السريع</div>
                      <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                        تعديل اسم الأكاديمية أو إعادة بناء البيانات
                      </div>
                    </div>
                  </div>
                </button>
                {expandedPref === 'admin' && (
                  <div className="px-4 pb-4 pt-1 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={academyNameDraft}
                        onChange={(e) => setAcademyNameDraft(e.target.value)}
                        className="flex-1 min-h-[38px] px-3 py-1.5 rounded-2xl border border-blue-200 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateAcademyName(academyNameDraft)}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white text-xs font-semibold cursor-pointer"
                      >
                        حفظ الاسم
                      </button>
                      <button
                        type="button"
                        onClick={onResetDb}
                        className="min-h-[38px] px-4 py-1.5 rounded-full border border-blue-200 dark:border-blue-400/25 text-xs font-medium text-slate-700 dark:text-blue-100 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                      >
                        إعادة بناء البيانات
                      </button>
                    </div>
                    {sidebarNotice && (
                      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                        {sidebarNotice}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Support & Reference Info List */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">الدعم والمعلومات</h3>
          <div className="rounded-3xl bg-white dark:bg-[#0A1F55]/85 border border-blue-200/80 dark:border-blue-400/20 divide-y divide-blue-100 dark:divide-blue-400/15 shadow-sm">
            <div className="px-4 py-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <KeyRound className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">أكواد المتدربين للتجربة</div>
                <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5 font-mono">
                  STU-101 (متوسط) · STU-102 (مبتدئ) · STU-103 (متقدم)
                </div>
              </div>
            </div>

            <div className="px-4 py-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Info className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">سياسة الأكاديمية</div>
                <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5 leading-relaxed">
                  {settings.academy_policy}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
