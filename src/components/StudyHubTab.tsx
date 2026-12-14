import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Clock,
  FileText,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Course } from '../types';

interface StudyHubTabProps {
  courses: Course[];
}

interface StudySessionLog {
  id: string;
  subject: string;
  minutes: number;
  completedAt: string;
}

interface SubjectSummaryItem {
  id: string;
  subject: string;
  unitTitle: string;
  summaryText: string;
  keyPoints: string;
  updatedAt: string;
}

const SESSIONS_STORAGE_KEY = 'acadex_study_sessions_v1';
const SUMMARIES_STORAGE_KEY = 'acadex_subject_summaries_v1';

function playCompletionTone() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Audio playback is optional and ignored if blocked
  }
}

export const StudyHubTab: React.FC<StudyHubTabProps> = ({ courses }) => {
  const defaultSubjects = useMemo(
    () =>
      courses.length > 0
        ? courses.map((c) => `${c.code} - ${c.title}`)
        : ['مادة عامة', 'البرمجة', 'قواعد البيانات'],
    [courses],
  );

  const [activeSubView, setActiveSubView] = useState<'all' | 'timer' | 'summaries'>('all');

  // === Study Timer State ===
  const focusMinutes = 25;
  const breakMinutes = 5;
  const totalRounds = 4;
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [sessions, setSessions] = useState<StudySessionLog[]>(() => {
    try {
      const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as StudySessionLog[]) : [];
    } catch {
      return [];
    }
  });

  const phaseDurationSeconds = (phase === 'focus' ? focusMinutes : breakMinutes) * 60;
  const completedRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota errors
    }
  }, [sessions]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (secondsLeft === 0 && !completedRef.current) {
      completedRef.current = true;
      playCompletionTone();

      if (phase === 'focus') {
        setSessions((prev) => [
          {
            id: `${Date.now()}`,
            subject: 'جلسة دراسة',
            minutes: focusMinutes,
            completedAt: new Date().toLocaleTimeString('ar-JO', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
          ...prev.slice(0, 19),
        ]);
        setPhase('break');
        setSecondsLeft(breakMinutes * 60);
      } else {
        if (currentRound < totalRounds) {
          setCurrentRound((r) => r + 1);
          setPhase('focus');
          setSecondsLeft(focusMinutes * 60);
        } else {
          setIsRunning(false);
          setCurrentRound(1);
          setPhase('focus');
          setSecondsLeft(focusMinutes * 60);
        }
      }
    } else if (secondsLeft > 0) {
      completedRef.current = false;
    }
  }, [secondsLeft, phase, focusMinutes, breakMinutes, currentRound, totalRounds]);

  const resetTimer = () => {
    setIsRunning(false);
    setPhase('focus');
    setCurrentRound(1);
    setSecondsLeft(focusMinutes * 60);
  };

  const switchPhase = () => {
    setIsRunning(false);
    if (phase === 'focus') {
      setPhase('break');
      setSecondsLeft(breakMinutes * 60);
    } else {
      setPhase('focus');
      setSecondsLeft(focusMinutes * 60);
    }
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const progressRatio =
    phaseDurationSeconds > 0
      ? Math.max(0, Math.min(1, (phaseDurationSeconds - secondsLeft) / phaseDurationSeconds))
      : 0;
  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  // === Subject Summaries State ===
  const [summaries, setSummaries] = useState<SubjectSummaryItem[]>(() => {
    try {
      const raw = localStorage.getItem(SUMMARIES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SubjectSummaryItem[]) : [];
    } catch {
      return [];
    }
  });
  const [summarySubject, setSummarySubject] = useState<string>(defaultSubjects[0] || 'مادة عامة');
  const [customSummarySubject, setCustomSummarySubject] = useState<string>('');
  const [unitTitle, setUnitTitle] = useState<string>('');
  const [rawLectureNotes, setRawLectureNotes] = useState<string>('');
  const [summaryText, setSummaryText] = useState<string>('');
  const [keyPoints, setKeyPoints] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [summarizingAi, setSummarizingAi] = useState<boolean>(false);
  const [summaryFeedback, setSummaryFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SUMMARIES_STORAGE_KEY, JSON.stringify(summaries));
    } catch {
      // Ignore storage quota errors
    }
  }, [summaries]);

  const resolvedSummarySubject =
    summarySubject === '__custom__'
      ? customSummarySubject.trim() || 'مادة مخصصة'
      : summarySubject;

  const handleAiSummarize = async () => {
    const raw = rawLectureNotes.trim();
    if (!raw) {
      setSummaryFeedback({ type: 'err', text: 'ألصق نص المحاضرة أو الملاحظات أولاً لتلخيصها.' });
      return;
    }
    setSummarizingAi(true);
    setSummaryFeedback(null);
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectTitle: resolvedSummarySubject,
          notes: raw,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSummaryFeedback({
          type: 'err',
          text: data.error || 'تعذر التلخيص التلقائي حالياً.',
        });
        return;
      }
      if (data.summary) setSummaryText(data.summary);
      if (Array.isArray(data.keyPoints) && data.keyPoints.length > 0) {
        setKeyPoints(data.keyPoints.map((p: string) => `• ${p}`).join('\n'));
      }
      setSummaryFeedback({ type: 'ok', text: 'تم توليد الملخص وأهم النقاط، يمكنك تعديلها وحفظها في مكان المادة.' });
    } catch {
      setSummaryFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم للتلخيص.' });
    } finally {
      setSummarizingAi(false);
    }
  };

  const handleSaveSummary = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUnit = unitTitle.trim();
    const cleanSummary = summaryText.trim();
    const cleanPoints = keyPoints.trim();
    if (!cleanUnit || (!cleanSummary && !cleanPoints)) {
      setSummaryFeedback({ type: 'err', text: 'أدخل عنوان الدرس أو الوحدة والملخص قبل الحفظ.' });
      return;
    }

    const nowText = new Date().toLocaleDateString('ar-JO', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    if (editingId) {
      setSummaries((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                subject: resolvedSummarySubject,
                unitTitle: cleanUnit,
                summaryText: cleanSummary,
                keyPoints: cleanPoints,
                updatedAt: nowText,
              }
            : item,
        ),
      );
      setEditingId(null);
    } else {
      setSummaries((prev) => [
        {
          id: `${Date.now()}`,
          subject: resolvedSummarySubject,
          unitTitle: cleanUnit,
          summaryText: cleanSummary,
          keyPoints: cleanPoints,
          updatedAt: nowText,
        },
        ...prev,
      ]);
    }

    setUnitTitle('');
    setRawLectureNotes('');
    setSummaryText('');
    setKeyPoints('');
    setSummaryFeedback({ type: 'ok', text: `تم حفظ الملخص في مكان مادة "${resolvedSummarySubject}".` });
  };

  const handleEditSummary = (item: SubjectSummaryItem) => {
    setEditingId(item.id);
    if (defaultSubjects.includes(item.subject)) {
      setSummarySubject(item.subject);
      setCustomSummarySubject('');
    } else {
      setSummarySubject('__custom__');
      setCustomSummarySubject(item.subject);
    }
    setUnitTitle(item.unitTitle);
    setSummaryText(item.summaryText);
    setKeyPoints(item.keyPoints);
    setSummaryFeedback(null);
  };

  const handleDeleteSummary = (id: string) => {
    setSummaries((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setUnitTitle('');
      setSummaryText('');
      setKeyPoints('');
    }
  };

  const availableSummarySubjects = useMemo(() => {
    const set = new Set<string>(defaultSubjects);
    for (const s of summaries) set.add(s.subject);
    return Array.from(set);
  }, [defaultSubjects, summaries]);

  const filteredSummaries = useMemo(
    () => (filterSubject === 'ALL' ? summaries : summaries.filter((s) => s.subject === filterSubject)),
    [summaries, filterSubject],
  );

  return (
    <div className="space-y-6">
      {/* View Filter */}
      <div className="flex flex-wrap items-center justify-end gap-3 pb-3 border-b border-blue-200/60 dark:border-blue-400/20">
        <div className="inline-flex items-center gap-1 bg-white/95 dark:bg-[#061847]/90 backdrop-blur-xl border border-blue-200/80 dark:border-blue-300/25 p-1 rounded-full shadow-xs">
          <button
            type="button"
            onClick={() => setActiveSubView((prev) => (prev === 'timer' ? 'all' : 'timer'))}
            className={`min-h-[34px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeSubView === 'timer'
                ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white shadow-sm'
                : 'text-slate-600 dark:text-blue-100/80 hover:text-[#1565FF] dark:hover:text-white'
            }`}
          >
            مؤقت الدراسة
          </button>
          <button
            type="button"
            onClick={() => setActiveSubView((prev) => (prev === 'summaries' ? 'all' : 'summaries'))}
            className={`min-h-[34px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeSubView === 'summaries'
                ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white shadow-sm'
                : 'text-slate-600 dark:text-blue-100/80 hover:text-[#1565FF] dark:hover:text-white'
            }`}
          >
            تلخيص المواد
          </button>
        </div>
      </div>

      {/* 1. STUDY TIMER CLOCK */}
      {(activeSubView === 'all' || activeSubView === 'timer') && (
        <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)]">
          <div className={`grid grid-cols-1 gap-6 items-center ${sessions.length > 0 ? 'lg:grid-cols-12' : ''}`}>
            {/* Circular Clock Face */}
            <div className={`${sessions.length > 0 ? 'lg:col-span-5' : ''} flex flex-col items-center justify-center gap-4`}>
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg className="w-44 h-44 -rotate-90" viewBox="0 0 180 180">
                  <circle
                    cx="90"
                    cy="90"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={ringRadius}
                    fill="none"
                    stroke={phase === 'focus' ? '#60A5FA' : '#34D399'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-semibold text-blue-200">
                    {phase === 'focus' ? 'وقت التركيز' : 'استراحة قصيرة'}
                  </span>
                  <div
                    dir="ltr"
                    className="text-4xl font-bold font-mono tabular-nums tracking-tight text-white mt-0.5"
                  >
                    {minsDisplay}:{secsDisplay}
                  </div>
                  <span className="text-[11px] text-blue-100/80 mt-1 tabular-nums">
                    الجولة {currentRound} من {totalRounds}
                  </span>
                </div>
              </div>

              {/* Clock Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className="min-h-[42px] px-6 py-2 rounded-full bg-white text-[#062266] hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isRunning ? 'إيقاف مؤقت' : 'ابدأ الدراسة'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  title="إعادة ضبط"
                  className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 border border-blue-200/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={switchPhase}
                  title="تبديل بين التركيز والاستراحة"
                  className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 border border-blue-200/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Completed Sessions */}
            {sessions.length > 0 && (
              <div className="lg:col-span-7">
                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-blue-300/20 px-4 py-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-blue-100 flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>آخر الجلسات المكتملة ({sessions.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sessions.slice(0, 4).map((s) => (
                      <span
                        key={s.id}
                        className="px-3 py-1 rounded-full bg-white/12 border border-blue-200/15 text-[11px] text-white tabular-nums"
                      >
                        {s.subject} · {s.minutes} د ({s.completedAt})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. SUBJECT SUMMARY SPACES */}
      {(activeSubView === 'all' || activeSubView === 'summaries') && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left/Start Form: Create or AI-Summarize Subject */}
          <form
            onSubmit={handleSaveSummary}
            className="lg:col-span-5 rounded-3xl border border-blue-200/80 dark:border-blue-300/25 bg-white/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#E5EFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center">
                  <BookMarked className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {editingId ? 'تعديل ملخص المادة' : 'مساحة تلخيص مادة'}
                </h3>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setUnitTitle('');
                    setSummaryText('');
                    setKeyPoints('');
                  }}
                  className="text-xs text-slate-500 dark:text-blue-200/75 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  إلغاء التعديل
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-blue-200/80 mb-1">
                  اختر المادة
                </label>
                <select
                  value={summarySubject}
                  onChange={(e) => setSummarySubject(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-200/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                >
                  {defaultSubjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                  <option value="__custom__">+ إضافة اسم مادة أخرى</option>
                </select>
              </div>

              {summarySubject === '__custom__' && (
                <input
                  type="text"
                  value={customSummarySubject}
                  onChange={(e) => setCustomSummarySubject(e.target.value)}
                  placeholder="اكتب اسم المادة الجديدة..."
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-2xl border border-blue-200/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                />
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-blue-200/80 mb-1">
                  عنوان الدرس أو الوحدة
                </label>
                <input
                  type="text"
                  value={unitTitle}
                  onChange={(e) => setUnitTitle(e.target.value)}
                  placeholder="مثال: الوحدة الثانية — التطبيع والعلاقات في SQL"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-2xl border border-blue-200/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              {/* Optional AI Auto-Summarizer Box */}
              <div className="rounded-2xl border border-blue-200/80 dark:border-blue-400/25 bg-blue-50/75 dark:bg-[#05143B]/80 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>تلخيص ذكي سريع (اختياري)</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAiSummarize}
                    disabled={summarizingAi || !rawLectureNotes.trim()}
                    className="px-3 py-1 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] disabled:opacity-45 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    {summarizingAi ? 'جاري التلخيص...' : 'لخّص النص'}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={rawLectureNotes}
                  onChange={(e) => setRawLectureNotes(e.target.value)}
                  placeholder="ألصق هنا نص المحاضرة الطويل ليتم تلخيصه وتنظيمه..."
                  className="w-full px-3 py-2 rounded-xl border border-blue-200/80 dark:border-blue-400/20 bg-white dark:bg-[#081C4D] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-blue-200/80 mb-1">
                  الملخص الشامل للمادة
                </label>
                <textarea
                  rows={4}
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                  placeholder="اكتب ملخصك المنظم للمادة أو الدرس هنا..."
                  className="w-full px-3 py-2 rounded-2xl border border-blue-200/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF] leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-blue-200/80 mb-1">
                  أهم المفاهيم ونقاط المراجعة
                </label>
                <textarea
                  rows={3}
                  value={keyPoints}
                  onChange={(e) => setKeyPoints(e.target.value)}
                  placeholder="• النقطة الأولى&#10;• النقطة الثانية"
                  className="w-full px-3 py-2 rounded-2xl border border-blue-200/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF] leading-relaxed"
                />
              </div>
            </div>

            {summaryFeedback && (
              <div
                className={`rounded-2xl border px-3 py-2 text-xs ${
                  summaryFeedback.type === 'ok'
                    ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    : 'border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                }`}
              >
                {summaryFeedback.text}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[42px] px-4 py-2 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'تحديث الملخص المحفوظ' : 'حفظ في ملخصات المادة'}</span>
            </button>
          </form>

          {/* Right/End Column: Dedicated Subject Spaces List */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200/80 dark:border-blue-300/25 bg-white/95 dark:bg-[#0A2363]/85 backdrop-blur-xl px-4 py-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1565FF] dark:text-[#60A5FA]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  أماكن تلخيص المواد المحفوظة ({filteredSummaries.length})
                </h3>
              </div>
              <select
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="min-h-[36px] px-3 py-1 rounded-full border border-blue-200/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs text-slate-700 dark:text-blue-100 focus:outline-none"
              >
                <option value="ALL">جميع المواد</option>
                {availableSummarySubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {filteredSummaries.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-white/85 dark:bg-[#0A2363]/75 backdrop-blur-md p-8 text-center space-y-2">
                <BookMarked className="w-7 h-7 text-[#2B82FF] mx-auto opacity-80" />
                <div className="text-sm font-semibold text-slate-800 dark:text-white">
                  لا توجد ملخصات محفوظة بعد لهذه المادة
                </div>
                <p className="text-xs text-slate-500 dark:text-blue-200/75">
                  اختر المادة من النموذج المجاور واكتب ملخصك أو استخدم التلخيص الذكي لحفظه هنا للرجوع إليه وقت المراجعة.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSummaries.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-3xl border border-blue-200/80 dark:border-blue-300/25 bg-white/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 space-y-3 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA]">
                          {item.subject}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                          {item.unitTitle}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-slate-400 dark:text-blue-200/65 flex items-center gap-1 ml-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {item.updatedAt}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEditSummary(item)}
                          title="تعديل"
                          className="w-8 h-8 rounded-full border border-blue-200/80 dark:border-blue-400/25 text-slate-600 dark:text-blue-100 hover:bg-blue-50 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSummary(item.id)}
                          title="حذف"
                          className="w-8 h-8 rounded-full border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {item.summaryText && (
                      <p className="text-xs text-slate-700 dark:text-blue-100/90 whitespace-pre-wrap leading-relaxed bg-blue-50/60 dark:bg-[#05143B]/75 rounded-2xl p-3.5 border border-blue-100/80 dark:border-blue-400/15">
                        {item.summaryText}
                      </p>
                    )}

                    {item.keyPoints && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA]">
                          أهم النقاط للمراجعة:
                        </div>
                        <p className="text-xs text-slate-600 dark:text-blue-200/80 whitespace-pre-wrap leading-relaxed">
                          {item.keyPoints}
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
