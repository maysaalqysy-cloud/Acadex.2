import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Clock,
  Globe,
  Heart,
  Info,
  KeyRound,
  LayoutGrid,
  LogOut,
  MapPin,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Table as TableIcon,
  UserCheck,
} from 'lucide-react';
import type { AcademySettings, AppLanguage, UserSession } from '../types';
import {
  formatNumber,
  localizeAcademyPolicy,
  localizeGov,
  localizeLevel,
  localizeServerMessage,
  localizeStudyMode,
} from '../utils/i18n';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
  user: UserSession;
  onSwitchUser?: (nextUser: UserSession) => void;
  onLogout: () => void;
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
  lang: AppLanguage;
  onToggleLang: () => void;
  coursesViewMode: 'grid' | 'table' | 'chart';
  onChangeCoursesViewMode: (mode: 'grid' | 'table' | 'chart') => void;
  coursesSavedOnly: boolean;
  onToggleCoursesSavedOnly: () => void;
  savedCoursesCount: number;
  onUpdateAcademyName: (name: string) => Promise<void>;
  onResetDb: () => Promise<void>;
  sidebarNotice: string;
}

const GOVERNORATES = ['عمّان', 'إربد', 'الزرقاء', 'العقبة', 'الكرك', 'أونلاين (عن بُعد)'];
const STUDY_MODES = ['مسائي', 'صباحي', 'نهاية الأسبوع'];

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  open,
  onClose,
  user,
  onLogout,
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
  lang,
  onToggleLang,
  coursesViewMode,
  onChangeCoursesViewMode,
  coursesSavedOnly,
  onToggleCoursesSavedOnly,
  savedCoursesCount,
  onUpdateAcademyName,
  onResetDb,
  sidebarNotice,
}) => {
  const [academyNameDraft, setAcademyNameDraft] = useState(settings.academy_name);
  const [expandedPref, setExpandedPref] = useState<'gov' | 'mode' | 'opts' | 'admin' | null>(null);
  const isEn = lang === 'en';

  useEffect(() => {
    setAcademyNameDraft(settings.academy_name);
  }, [settings.academy_name]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#020A1E]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#E5F0FF] to-[#D4E6FF] dark:from-[#103896] dark:to-[#0B286E] border border-blue-300/80 dark:border-blue-300/25 p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Account & Login Switcher Section */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isEn ? 'Account & Sign In' : 'الحساب وتسجيل الدخول'}
          </h3>
          <div className="rounded-3xl bg-[#EEF5FF] dark:bg-[#0A1F55]/85 border border-blue-300/70 dark:border-blue-400/20 divide-y divide-blue-200/70 dark:divide-blue-400/15 shadow-sm overflow-hidden">
            <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                      {user.username}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#C8DFFF] dark:bg-blue-500/25 text-[#0E3A9E] dark:text-[#60A5FA]">
                      {isAdmin ? (isEn ? 'Admin Account' : 'حساب الإدارة') : isEn ? 'Student Account' : 'حساب المتدرب'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-blue-200/75 mt-0.5 font-mono">
                    {user.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white dark:bg-rose-500/20 dark:hover:bg-rose-600 dark:text-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isEn ? 'Sign Out' : 'تسجيل الخروج'}</span>
              </button>
            </div>

            <div>
              <button
                type="button"
                onClick={onLogout}
                className={`w-full min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-3 group hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all cursor-pointer ${
                  isEn ? 'text-left' : 'text-right'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-white transition-colors">
                      {isEn ? 'Sign In & Switch Account' : 'تسجيل الدخول وتبديل الحساب'}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-blue-200/75 group-hover:text-blue-100/80 mt-0.5 transition-colors">
                      {isEn
                        ? 'Switch instantly between student and admin or sign in with another account'
                        : 'بدّل فوراً بين المتدرب والإدارة أو سجّل الدخول بحساب آخر'}
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Preferences Grouped List */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isEn ? 'Preferences & Settings' : 'التفضيلات والإعدادات'}
          </h3>
          <div className="rounded-3xl bg-[#EEF5FF] dark:bg-[#0A1F55]/85 border border-blue-300/70 dark:border-blue-400/20 divide-y divide-blue-200/70 dark:divide-blue-400/15 shadow-sm overflow-hidden">
            {/* Row 1: Branch / Governorate */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedPref(expandedPref === 'gov' ? null : 'gov')}
                className={`w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 group hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all cursor-pointer ${
                  isEn ? 'text-left' : 'text-right'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-white transition-colors">
                      {isEn ? 'Branch / Governorate' : 'الفرع / المحافظة'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/80 mt-0.5 transition-colors">
                      {isEn
                        ? `Current selection: ${localizeGov(selectedGov, lang)}`
                        : `الاختيار الحالي: ${selectedGov}`}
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
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white ${
                        selectedGov === gov
                          ? 'bg-[#C8DFFF] dark:bg-[#103896] border-[#2B82FF] text-[#0E3A9E] dark:text-white'
                          : 'bg-[#DCEBFF] dark:bg-[#05143B] border-blue-200 dark:border-blue-400/20 text-slate-700 dark:text-blue-100'
                      }`}
                    >
                      {localizeGov(gov, lang)}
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
                className={`w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 group hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all cursor-pointer ${
                  isEn ? 'text-left' : 'text-right'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-white transition-colors">
                      {isEn ? 'Study Period' : 'الفترة التدريبية'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/80 mt-0.5 transition-colors">
                      {isEn
                        ? `Preferred period: ${localizeStudyMode(studyMode, lang)}`
                        : `الفترة المفضلة: ${studyMode}`}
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
                      className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white ${
                        studyMode === mode
                          ? 'bg-[#C8DFFF] dark:bg-[#103896] border-[#2B82FF] text-[#0E3A9E] dark:text-white'
                          : 'bg-[#DCEBFF] dark:bg-[#05143B] border-blue-200 dark:border-blue-400/20 text-slate-700 dark:text-blue-100'
                      }`}
                    >
                      {localizeStudyMode(mode, lang)}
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
                className={`w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 group hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all cursor-pointer ${
                  isEn ? 'text-left' : 'text-right'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-white transition-colors">
                      {isEn ? 'Additional Course Options' : 'خيارات الدورة الإضافية'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/80 mt-0.5 transition-colors">
                      {isEn
                        ? 'Accredited certificate · Fee installments · Laptop availability'
                        : 'الشهادة المعتمدة · تقسيط الرسوم · توفر اللابتوب'}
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
                    <span>{isEn ? 'Accredited completion certificate' : 'شهادة إتمام معتمدة'}</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={needInstallment}
                      onChange={(e) => onToggleInstallment(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>{isEn ? 'Course fee installments' : 'تقسيط رسوم الدورة'}</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={hasLaptop}
                      onChange={(e) => onToggleLaptop(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>{isEn ? 'I have a laptop for training' : 'لدي جهاز لابتوب للتدريب'}</span>
                  </label>
                </div>
              )}
            </div>

            {/* Row 4: Theme Switcher */}
            <button
              type="button"
              onClick={onToggleTheme}
              className={`w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 group hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all cursor-pointer ${
                isEn ? 'text-left' : 'text-right'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                  {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-white transition-colors">
                    {isEn ? 'Platform Theme' : 'مظهر المنصة'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-blue-200/75 group-hover:text-blue-100/80 mt-0.5 transition-colors">
                    {isEn
                      ? `Current theme: ${isDark ? 'Night Blue' : 'Light Blue'}`
                      : `المظهر الحالي: ${isDark ? 'الأزرق الليلي' : 'الأزرق الفاتح'}`}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#C8DFFF] dark:bg-white/15 group-hover:bg-white/20 group-hover:text-white text-xs font-semibold text-[#0E3A9E] dark:text-white shrink-0 transition-colors">
                {isEn ? 'Switch' : 'تبديل'}
              </span>
            </button>

            {/* Row 4b: Language Switcher */}
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={isEn ? 'Switch language to Arabic' : 'تغيير اللغة إلى الإنجليزية'}
              className={`w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 group hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all cursor-pointer ${
                isEn ? 'text-left' : 'text-right'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                  <Globe className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-white transition-colors">
                    {isEn ? 'Platform Language' : 'لغة المنصة'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-blue-200/75 group-hover:text-blue-100/80 mt-0.5 transition-colors">
                    {isEn ? 'Current language: English (LTR)' : 'اللغة الحالية: العربية (RTL)'}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#C8DFFF] dark:bg-white/15 group-hover:bg-white/20 group-hover:text-white text-xs font-bold text-[#0E3A9E] dark:text-white shrink-0 transition-colors">
                {isEn ? 'العربية' : 'English'}
              </span>
            </button>

            {/* Row 5: Courses View Mode & Saved Filter */}
            <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {isEn ? 'Courses View Mode' : 'طريقة عرض الدورات'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-blue-200/75 mt-0.5">
                    {isEn
                      ? 'Cards, full table, capacity chart, or saved only'
                      : 'بطاقات، جدول كامل، السعة، أو المحفوظة فقط'}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onToggleCoursesSavedOnly}
                  className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    coursesSavedOnly
                      ? 'bg-rose-500 border-rose-400 text-white shadow-sm'
                      : 'bg-[#DCEBFF] dark:bg-[#05143B] border-blue-300/80 dark:border-blue-400/20 text-[#0E3A9E] dark:text-blue-100 hover:border-rose-400'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${coursesSavedOnly ? 'fill-current' : ''}`} />
                  <span>
                    {isEn
                      ? `Saved (${formatNumber(savedCoursesCount, lang)})`
                      : `المحفوظة (${savedCoursesCount})`}
                  </span>
                </button>
                <div className="inline-flex items-center p-1 rounded-full bg-[#DCEBFF] dark:bg-[#05143B] border border-blue-300/80 dark:border-blue-400/20">
                  <button
                    type="button"
                    onClick={() => onChangeCoursesViewMode('grid')}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                      coursesViewMode === 'grid'
                        ? 'bg-white dark:bg-[#103896] text-[#0E3A9E] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-blue-100/75'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>{isEn ? 'Cards' : 'بطاقات'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCoursesViewMode('table')}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                      coursesViewMode === 'table'
                        ? 'bg-white dark:bg-[#103896] text-[#0E3A9E] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-blue-100/75'
                    }`}
                  >
                    <TableIcon className="w-3 h-3" />
                    <span>{isEn ? 'Table' : 'جدول كامل'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCoursesViewMode('chart')}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                      coursesViewMode === 'chart'
                        ? 'bg-white dark:bg-[#103896] text-[#0E3A9E] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-blue-100/75'
                    }`}
                  >
                    <BarChart3 className="w-3 h-3" />
                    <span>{isEn ? 'Capacity' : 'السعة'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Row 5 (Admin Only): Quick Academy Control */}
            {isAdmin && (
              <div>
                <button
                  type="button"
                  onClick={() => setExpandedPref(expandedPref === 'admin' ? null : 'admin')}
                  className={`w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 group hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all cursor-pointer ${
                    isEn ? 'text-left' : 'text-right'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] group-hover:bg-white/15 group-hover:border-white/25 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-white transition-colors">
                        {isEn ? 'Quick Admin Controls' : 'تحكم الإدارة السريع'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-blue-200/75 group-hover:text-blue-100/80 mt-0.5 transition-colors">
                        {isEn
                          ? 'Update academy name or rebuild default database'
                          : 'تعديل اسم الأكاديمية أو إعادة بناء البيانات'}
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
                        className="flex-1 min-h-[38px] px-3 py-1.5 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateAcademyName(academyNameDraft)}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Save Name' : 'حفظ الاسم'}
                      </button>
                      <button
                        type="button"
                        onClick={onResetDb}
                        className="min-h-[38px] px-4 py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#DCEBFF] dark:bg-transparent text-xs font-medium text-slate-700 dark:text-blue-100 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all cursor-pointer"
                      >
                        {isEn ? 'Reset Database' : 'إعادة بناء البيانات'}
                      </button>
                    </div>
                    {sidebarNotice && (
                      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                        {localizeServerMessage(sidebarNotice, lang)}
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
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isEn ? 'Support & Information' : 'الدعم والمعلومات'}
          </h3>
          <div className="rounded-3xl bg-[#EEF5FF] dark:bg-[#0A1F55]/85 border border-blue-300/70 dark:border-blue-400/20 divide-y divide-blue-200/70 dark:divide-blue-400/15 shadow-sm">
            <div className="px-4 py-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <KeyRound className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {isEn ? 'Demo Trainee Codes' : 'أكواد المتدربين للتجربة'}
                </div>
                <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5 font-mono">
                  STU-101 ({localizeLevel('متوسط', lang)}) · STU-102 ({localizeLevel('مبتدئ', lang)}) · STU-103 ({localizeLevel('متقدم', lang)})
                </div>
              </div>
            </div>

            <div className="px-4 py-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Info className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {isEn ? 'Academy Policy' : 'سياسة الأكاديمية'}
                </div>
                <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5 leading-relaxed">
                  {localizeAcademyPolicy(settings.academy_policy, lang)}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
