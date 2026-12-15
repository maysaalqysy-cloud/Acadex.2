import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  Database,
  Heart,
  LayoutGrid,
  PlayCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Timer,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { AppLanguage, Course } from '../types';
import codingLabImg from '../assets/images/programming_coding_lab_1797189375226.jpg';
import loginBgImg from '../assets/images/programming_login_bg_1797189375602.jpg';
import campusImg from '../assets/images/academy_campus_banner_1797185751579.jpg';
import heroImg from '../assets/images/academy_login_hero_1797185750949.jpg';
import {
  formatCurrencyJod,
  formatNumber,
  localizeCourseTitle,
  localizeLevel,
  localizeTrack,
} from '../utils/i18n';

export type AppTabId =
  | 'hub'
  | 'chat'
  | 'courses'
  | 'plan'
  | 'study'
  | 'savings'
  | 'students'
  | 'approvals'
  | 'settings';

interface OverviewHubProps {
  isAdmin: boolean;
  lang: AppLanguage;
  courses: Course[];
  savedCourses: string[];
  onToggleSaveCourse: (code: string) => Promise<void>;
  onDeleteCourse?: (code: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  counts: {
    courses: number;
    sections: number;
    availableSeats: number;
    pendingApprovals: number;
    enrollments: number;
    students: number;
  };
  onNavigate: (tab: AppTabId) => void;
}

const COURSE_IMAGES = [codingLabImg, heroImg, campusImg, loginBgImg];
const YOUTUBE_PROGRAMMING_URL = 'https://www.youtube.com/?app=desktop&hl=ar';

export const OverviewHub: React.FC<OverviewHubProps> = ({
  isAdmin,
  lang,
  courses,
  savedCourses,
  onToggleSaveCourse,
  onDeleteCourse,
  counts,
  onNavigate,
}) => {
  const isEn = lang === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [heroSlide, setHeroSlide] = useState<number>(0);

  const categoryTiles: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'ALL', label: isEn ? 'All' : 'الكل', icon: <LayoutGrid className="w-5 h-5" /> },
    { id: 'SAVED', label: isEn ? 'Saved' : 'المحفوظة', icon: <Heart className="w-5 h-5" /> },
    { id: 'SOFTWARE', label: isEn ? 'Coding & Web' : 'البرمجة والويب', icon: <Code2 className="w-5 h-5" /> },
    { id: 'AI', label: isEn ? 'AI & Data' : 'الذكاء والبيانات', icon: <Cpu className="w-5 h-5" /> },
    { id: 'DB', label: isEn ? 'Databases' : 'قواعد البيانات', icon: <Database className="w-5 h-5" /> },
    { id: 'SEC', label: isEn ? 'Cybersecurity' : 'الأمن السيبراني', icon: <ShieldCheck className="w-5 h-5" /> },
  ];

  const slides: Array<{
    title: string;
    subtitle: string;
    ctaLabel: string;
    targetTab: AppTabId;
    image: string;
  }> = [
    {
      title: isEn
        ? 'Advance Your Coding Skills Step by Step'
        : 'طوّر مهاراتك البرمجية بخطوات عملية',
      subtitle: isEn
        ? `${formatNumber(counts.courses, lang)} specialized courses and ${formatNumber(counts.availableSeats, lang)} seats open for immediate enrollment across modern tracks.`
        : `${counts.courses} دورات متخصصة و ${counts.availableSeats} مقعداً متاحاً للتسجيل الفوري في المسارات الحديثة.`,
      ctaLabel: isEn ? 'Explore Courses' : 'استكشف الدورات',
      targetTab: 'courses',
      image: codingLabImg,
    },
    {
      title: isEn
        ? 'Your Smart Academic Assistant Is Always Ready'
        : 'مساعدك الأكاديمي الذكي معك دائماً',
      subtitle: isEn
        ? 'Ask about any training track, inspect your standing, or submit an enrollment request effortlessly.'
        : 'استفسر عن أي مسار تدريبي، افحص وضعك، أو ارفع طلب تسجيلك بكل سلاسة.',
      ctaLabel: isEn ? 'Chat with Assistant' : 'تحدث مع المساعد',
      targetTab: 'chat',
      image: heroImg,
    },
    isAdmin
      ? {
          title: isEn
            ? 'Track Course Revenue & Net Returns'
            : 'حساب الإيرادات العائدة من الكورسات',
          subtitle: isEn
            ? 'Monitor gross tuition revenue, operating cost deductions, and net return per course.'
            : 'تابع إجمالي الإيرادات، خصم التكاليف التشغيلية، وصافي العوائد لكل كورس.',
          ctaLabel: isEn ? 'Revenue Calculator' : 'حساب الإيرادات',
          targetTab: 'savings',
          image: campusImg,
        }
      : {
          title: isEn
            ? 'Focus Timer & Organized Course Summaries'
            : 'مؤقت دراسة وملخصات منظمة لموادك',
          subtitle: isEn
            ? 'Structure your study sessions and save key concepts for every subject in your personal study hub.'
            : 'نظّم جلسات تركيزك واحفظ أهم مفاهيم كل مادة في مساحتك الدراسية الخاصة.',
          ctaLabel: isEn ? 'Start Studying' : 'ابدأ المذاكرة',
          targetTab: 'study',
          image: campusImg,
        },
  ];

  const currentSlide = slides[heroSlide] || slides[0];

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (activeCategory === 'SAVED' && !savedCourses.includes(c.code)) return false;
      if (activeCategory === 'SOFTWARE' && !c.track_name.includes('البرمجيات')) return false;
      if (activeCategory === 'AI' && !c.track_name.includes('الذكاء')) return false;
      if (activeCategory === 'DB' && !c.track_name.includes('قواعد البيانات')) return false;
      if (activeCategory === 'SEC' && !c.track_name.includes('الأمن')) return false;
      if (levelFilter !== 'ALL' && !c.level.includes(levelFilter)) return false;
      if (!q) return true;
      const enTitle = localizeCourseTitle(c.code, c.title, 'en').toLowerCase();
      const enTrack = localizeTrack(c.track_name, 'en').toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.track_name.toLowerCase().includes(q) ||
        enTitle.includes(q) ||
        enTrack.includes(q)
      );
    });
  }, [courses, savedCourses, activeCategory, levelFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* 1. Pill Search Bar + Filter Toggle Button */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className={`w-4 h-4 text-slate-500 dark:text-blue-200/70 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isEn ? 'left-4' : 'right-4'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn ? 'Search for a course, track, or code...' : 'ابحث عن دورة، مسار، أو رمز...'
              }
              className={`w-full min-h-[46px] py-2.5 rounded-full bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl border border-blue-300/80 dark:border-blue-300/25 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-blue-200/60 shadow-sm focus:outline-none focus:border-[#2B7FFF] ${
                isEn ? 'pl-11 pr-4' : 'pr-11 pl-4'
              }`}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-label={isEn ? 'Filter by level' : 'تصفية المستوى'}
            className={`w-[46px] h-[46px] rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-sm hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white ${
              showFilters || levelFilter !== 'ALL'
                ? 'bg-[#C8DFFF] dark:bg-[#103896] border-[#2B82FF] text-[#0E3A9E] dark:text-white ring-2 ring-[#2B82FF]/30'
                : 'bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-xl border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-blue-100'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 px-1">
            {['ALL', 'مبتدئ', 'متوسط', 'متقدم'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white ${
                  levelFilter === lvl
                    ? 'bg-[#C8DFFF] dark:bg-[#103896] border-[#2B82FF] text-[#0E3A9E] dark:text-white shadow-sm'
                    : 'bg-[#EEF5FF] dark:bg-[#061847]/90 border-blue-300/80 dark:border-blue-300/20 text-slate-800 dark:text-blue-100/85'
                }`}
              >
                {lvl === 'ALL' ? (isEn ? 'All Levels' : 'جميع المستويات') : localizeLevel(lvl, lang)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Featured Hero Banner Card */}
      <section className="space-y-3">
        <div
          className={`group relative rounded-3xl overflow-hidden border border-blue-400/30 shadow-[0_20px_50px_-14px_rgba(3,16,56,0.75)] ${
            isEn
              ? 'bg-gradient-to-r from-[#041742] via-[#092F82] to-[#1354D1]'
              : 'bg-gradient-to-l from-[#041742] via-[#092F82] to-[#1354D1]'
          }`}
        >
          <button
            type="button"
            aria-label={isEn ? 'Previous slide' : 'الشريحة السابقة'}
            onClick={() => setHeroSlide((prev) => (prev - 1 + slides.length) % slides.length)}
            className={`absolute top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#041232]/55 hover:bg-[#041232]/80 backdrop-blur-md border border-blue-300/25 text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer ${
              isEn ? 'left-2.5' : 'right-2.5'
            }`}
          >
            {isEn ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          <button
            type="button"
            aria-label={isEn ? 'Next slide' : 'الشريحة التالية'}
            onClick={() => setHeroSlide((prev) => (prev + 1) % slides.length)}
            className={`absolute top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#041232]/55 hover:bg-[#041232]/80 backdrop-blur-md border border-blue-300/25 text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer ${
              isEn ? 'right-2.5' : 'left-2.5'
            }`}
          >
            {isEn ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div
              className={`md:col-span-7 p-6 sm:p-8 space-y-4 relative z-10 ${
                isEn ? 'text-left' : 'text-right'
              }`}
            >
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
                {currentSlide.title}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/85 leading-relaxed max-w-md">
                {currentSlide.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate(currentSlide.targetTab)}
                  className="min-h-[42px] px-6 py-2 rounded-full bg-[#EEF5FF] text-[#062266] text-xs sm:text-sm font-bold hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white border border-blue-300/40 transition-all shadow-md shadow-blue-950/30 cursor-pointer"
                >
                  {currentSlide.ctaLabel}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onNavigate('approvals')}
                    className="min-h-[42px] px-4 py-2 rounded-full bg-white/12 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] border border-blue-200/25 text-white text-xs font-semibold transition-all cursor-pointer tabular-nums"
                  >
                    {isEn
                      ? `Pending Approvals (${formatNumber(counts.pendingApprovals, lang)})`
                      : `الموافقات المعلقة (${counts.pendingApprovals})`}
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-5 h-44 md:h-64 relative overflow-hidden">
              <img
                src={currentSlide.image}
                alt={currentSlide.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div
                className={`hidden md:block absolute inset-y-0 w-20 ${
                  isEn
                    ? 'left-0 bg-gradient-to-r from-[#092C7A] to-transparent'
                    : 'right-0 bg-gradient-to-l from-[#092C7A] to-transparent'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Carousel Dots */}
        <div className="flex items-center justify-center gap-2">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={isEn ? `Slide ${idx + 1}` : `الشريحة ${idx + 1}`}
              onClick={() => setHeroSlide(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                heroSlide === idx
                  ? 'w-5 bg-[#2B82FF] dark:bg-[#60A5FA]'
                  : 'w-2 bg-blue-300/80 dark:bg-blue-300/30 hover:bg-blue-400/80'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 3. Horizontal Category Icon Tiles */}
      <section className="flex items-start justify-between sm:justify-start gap-3 sm:gap-5 overflow-x-auto pb-1">
        {categoryTiles.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
            >
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-all group-hover:bg-[#072364] dark:group-hover:bg-[#072364] group-hover:bg-gradient-to-b group-hover:from-[#0A3594] group-hover:via-[#072364] group-hover:to-[#04143B] group-hover:border-blue-400/35 group-hover:text-white group-hover:shadow-lg group-hover:shadow-blue-950/35 ${
                  active
                    ? 'bg-[#C8DFFF] dark:bg-[#103896] border-[#2B82FF] text-[#0E3A9E] dark:text-white ring-2 ring-[#2B82FF]/30'
                    : 'bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-md border-blue-300/85 dark:border-blue-300/25 text-[#0E3A9E] dark:text-blue-100'
                }`}
              >
                {cat.icon}
              </div>
              <span
                className={`text-xs font-semibold whitespace-nowrap ${
                  active ? 'text-[#1565FF] dark:text-[#60A5FA]' : 'text-slate-700 dark:text-blue-100/90'
                }`}
              >
                {cat.label}
              </span>
            </button>
          );
        })}

        <a
          href={YOUTUBE_PROGRAMMING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl border bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-md border-rose-300/80 dark:border-rose-400/30 text-rose-600 dark:text-rose-400 group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-500 flex items-center justify-center transition-all shadow-sm">
            <PlayCircle className="w-5 h-5" />
          </div>
          <span className="text-xs font-semibold whitespace-nowrap text-slate-700 dark:text-blue-100/90 group-hover:text-rose-600 dark:group-hover:text-rose-400">
            {isEn ? 'Coding Videos' : 'فيديوهات البرمجة'}
          </span>
        </a>

        <button
          type="button"
          onClick={() => onNavigate(isAdmin ? 'savings' : 'study')}
          className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl border bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-md border-blue-300/85 dark:border-blue-300/25 text-[#0E3A9E] dark:text-blue-100 group-hover:bg-[#072364] dark:group-hover:bg-[#072364] group-hover:bg-gradient-to-b group-hover:from-[#0A3594] group-hover:via-[#072364] group-hover:to-[#04143B] group-hover:border-blue-400/35 group-hover:text-white flex items-center justify-center transition-all">
            {isAdmin ? <TrendingUp className="w-5 h-5" /> : <Timer className="w-5 h-5" />}
          </div>
          <span className="text-xs font-semibold whitespace-nowrap text-slate-700 dark:text-blue-100/90">
            {isAdmin ? (isEn ? 'Revenue' : 'حساب الإيرادات') : isEn ? 'Study Timer' : 'مؤقت الدراسة'}
          </span>
        </button>
      </section>

      {/* 4. Featured Courses Showcase */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            {isEn ? 'Featured Training Courses' : 'أبرز الدورات التدريبية'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-xs font-semibold text-[#1565FF] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>{isEn ? 'View All' : 'عرض الكل'}</span>
            {isEn ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-blue-300 dark:border-blue-300/25 bg-[#E5F0FF]/90 dark:bg-[#0A2363]/75 backdrop-blur-md p-8 text-center text-xs text-slate-600 dark:text-blue-200/75">
            {isEn ? 'No courses match your current search.' : 'لا توجد دورات مطابقة لبحثك الحالي.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCourses
              .slice(0, activeCategory === 'SAVED' ? filteredCourses.length : 8)
              .map((course, idx) => {
                const isFav = savedCourses.includes(course.code);
                const thumb = COURSE_IMAGES[idx % COURSE_IMAGES.length];
                const displayTitle = localizeCourseTitle(course.code, course.title, lang);
                const displayTrack = localizeTrack(course.track_name, lang);
                const displayLevel = localizeLevel(course.level, lang);
                return (
                  <article
                    key={course.code}
                    className="rounded-3xl bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl border border-blue-300/75 dark:border-blue-300/25 p-3 flex flex-col justify-between gap-3 shadow-sm hover:border-[#2B7FFF] dark:hover:border-blue-300/45 transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate('courses')}
                      className={`${isEn ? 'text-left' : 'text-right'} space-y-2.5 cursor-pointer w-full`}
                    >
                      <div className="relative h-32 rounded-2xl overflow-hidden bg-[#041438]">
                        <img
                          src={thumb}
                          alt={displayTitle}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#031233]/85 via-transparent to-transparent" />
                        <span
                          className={`absolute bottom-2 text-[10px] font-semibold text-blue-100 ${
                            isEn ? 'left-2.5' : 'right-2.5'
                          }`}
                        >
                          {displayLevel} · {course.code}
                        </span>
                      </div>
                      <div className="px-0.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                          {displayTitle}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-blue-200/75 mt-0.5 flex items-center gap-1.5">
                          <BookOpen className="w-3 h-3 shrink-0 text-[#2B82FF] dark:text-[#60A5FA]" />
                          <span className="truncate">{displayTrack}</span>
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center justify-between pt-1.5 px-0.5 border-t border-blue-200/70 dark:border-blue-400/15">
                      <span className="text-sm font-bold text-[#1565FF] dark:text-[#60A5FA] tabular-nums">
                        {formatCurrencyJod(Number(course.fee_jod || 0), lang, 0)}
                      </span>
                      <div className="flex items-center gap-1">
                        {course.track_name.includes('البرمجيات') && (
                          <a
                            href={YOUTUBE_PROGRAMMING_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={isEn ? 'Programming videos on YouTube' : 'فيديوهات البرمجة على YouTube'}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white text-[10px] font-semibold transition-colors"
                          >
                            <PlayCircle className="w-3 h-3" />
                            <span>{isEn ? 'YouTube' : 'يوتيوب'}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleSaveCourse(course.code)}
                          aria-label={
                            isFav
                              ? isEn
                                ? 'Remove from saved'
                                : 'حذف من المحفوظات'
                              : isEn
                              ? 'Save course'
                              : 'حفظ الدورة'
                          }
                          title={
                            isFav
                              ? isEn
                                ? 'Remove from saved'
                                : 'حذف من المحفوظات'
                              : isEn
                              ? 'Save course'
                              : 'حفظ الدورة'
                          }
                          className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                            isFav
                              ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/20'
                              : 'text-slate-400 dark:text-blue-200/60 hover:text-rose-500'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                        {isAdmin && onDeleteCourse && (
                          <button
                            type="button"
                            onClick={() => onDeleteCourse(course.code)}
                            aria-label={isEn ? `Delete course ${course.code}` : `حذف الدورة ${course.code}`}
                            title={isEn ? 'Delete course' : 'حذف الدورة'}
                            className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/20 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>
        )}
      </section>
    </div>
  );
};
