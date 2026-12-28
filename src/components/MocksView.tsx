import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Clock,
  Headphones,
  History,
  Loader2,
  Mic,
  PenTool,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { CAMBRIDGE_BOOKS } from '../data/content';
import {
  fetchAnswerKeyAfterSubmit,
  saveMockAttemptProgress,
  unlockAnswerKeyOnSubmit,
} from '../lib/firestoreStore';
import type {
  CloudMockAnswerKey,
  CloudMockAttempt,
  CloudMockTest,
  DifficultyLevel,
  SkillKey,
} from '../types/ielts';

const ORIGINAL_VOLUMES: Array<{
  id: string;
  level: DifficultyLevel;
  vol: string;
  title: string;
  module: 'reading' | 'listening';
  subtitle: string;
  bg: string;
  ink: string;
}> = [
  { id: 'ro-r1', level: 'Beginner', vol: '01', title: 'Academic Reading', module: 'reading', subtitle: 'Foundation · 2 passages', bg: '#2C5647', ink: '#FFFFFF' },
  { id: 'ro-r2', level: 'Intermediate', vol: '02', title: 'Academic Reading', module: 'reading', subtitle: 'Matching Headings · 3 passages', bg: '#45688A', ink: '#FFFFFF' },
  { id: 'ro-r3', level: 'IELTS Level', vol: '03', title: 'Academic Reading', module: 'reading', subtitle: 'Full IELTS Timing · T/F/NG', bg: '#7A6842', ink: '#FFFFFF' },
  { id: 'ro-l1', level: 'Beginner', vol: '01', title: 'Academic Listening', module: 'listening', subtitle: 'Form Completion · 2 sections', bg: '#2C5647', ink: '#FFFFFF' },
  { id: 'ro-l2', level: 'Intermediate', vol: '02', title: 'Academic Listening', module: 'listening', subtitle: 'Distractor Drills · 3 sections', bg: '#45688A', ink: '#FFFFFF' },
  { id: 'ro-l3', level: 'IELTS Level', vol: '03', title: 'Academic Listening', module: 'listening', subtitle: 'Academic Lectures · Clues', bg: '#7A6842', ink: '#FFFFFF' },
];

function estimateBand(pct: number): number {
  if (pct >= 92) return 8.5;
  if (pct >= 83) return 8.0;
  if (pct >= 74) return 7.5;
  if (pct >= 65) return 7.0;
  if (pct >= 55) return 6.5;
  if (pct >= 45) return 6.0;
  if (pct >= 35) return 5.5;
  return 5.0;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MocksView() {
  const { user, isAdmin } = useAuth();
  const {
    setRoute,
    cloudMockTests,
    mockAttempts,
    refreshAttempts,
    recordSkillScore,
  } = useStore();

  const [section, setSection] = useState<'timed' | 'history' | 'originals' | 'cambridge'>('timed');
  const [moduleTab, setModuleTab] = useState<'reading' | 'listening'>('reading');
  const [levelFilter, setLevelFilter] = useState<'All' | DifficultyLevel>('All');

  // Active timed exam state
  const [activeTest, setActiveTest] = useState<CloudMockTest | null>(null);
  const [attemptId, setAttemptId] = useState<string>('');
  const [startedAt, setStartedAt] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Completed / review state
  const [reviewAttempt, setReviewAttempt] = useState<CloudMockAttempt | null>(null);
  const [reviewKey, setReviewKey] = useState<CloudMockAnswerKey | null>(null);
  const [reviewTest, setReviewTest] = useState<CloudMockTest | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);

  const saveTimerRef = useRef<number | null>(null);

  const startMockTest = (test: CloudMockTest) => {
    const newId = `att_${test.id}_${Date.now()}`;
    const now = new Date().toISOString();
    setActiveTest(test);
    setAttemptId(newId);
    setStartedAt(now);
    setAnswers({});
    setCurrentQIdx(0);
    setSecondsLeft(Math.max(60, test.durationMin * 60));
    setReviewAttempt(null);
    setReviewKey(null);
    setReviewTest(null);

    if (user) {
      saveMockAttemptProgress(user.uid, {
        id: newId,
        userId: user.uid,
        testId: test.id,
        testTitle: test.title,
        module: test.module,
        level: test.level,
        status: 'in_progress',
        answers: {},
        totalQuestions: test.questions.length,
        correctCount: 0,
        incorrectCount: 0,
        percentage: 0,
        estimatedBand: 0,
        sectionBreakdown: {},
        weakAreas: [],
        startedAt: now,
      }).catch(console.error);
    }
  };

  const handleAnswerChange = (qId: string, val: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [qId]: val };
      if (user && activeTest && attemptId) {
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        setSavingDraft(true);
        saveTimerRef.current = window.setTimeout(() => {
          saveMockAttemptProgress(user.uid, {
            id: attemptId,
            userId: user.uid,
            testId: activeTest.id,
            testTitle: activeTest.title,
            module: activeTest.module,
            level: activeTest.level,
            status: 'in_progress',
            answers: next,
            totalQuestions: activeTest.questions.length,
            correctCount: 0,
            incorrectCount: 0,
            percentage: 0,
            estimatedBand: 0,
            sectionBreakdown: {},
            weakAreas: [],
            startedAt,
          })
            .catch(console.error)
            .finally(() => setSavingDraft(false));
        }, 700);
      }
      return next;
    });
  };

  const handleSubmitExam = useCallback(async () => {
    if (!user || !activeTest || !attemptId || submitting) return;
    setSubmitting(true);
    try {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      // 1) Unlock answer key per firestore.rules (creates users/{uid}/submittedTests/{testId})
      await unlockAnswerKeyOnSubmit(user.uid, activeTest.id);
      // 2) Fetch official key now that submission proof exists
      const key = await fetchAnswerKeyAfterSubmit(activeTest.id);
      const keyAnswers = key?.answers || {};

      let correct = 0;
      const breakdown: Record<string, { correct: number; total: number }> = {};

      for (const q of activeTest.questions) {
        const sec = q.section || 'General';
        if (!breakdown[sec]) breakdown[sec] = { correct: 0, total: 0 };
        breakdown[sec].total += 1;
        const userAns = (answers[q.id] || '').trim().toLowerCase();
        const rightAns = (keyAnswers[q.id] || '').trim().toLowerCase();
        if (userAns && rightAns && userAns === rightAns) {
          correct += 1;
          breakdown[sec].correct += 1;
        }
      }

      const total = Math.max(1, activeTest.questions.length);
      const incorrect = total - correct;
      const pct = Math.round((correct / total) * 100);
      const band = estimateBand(pct);
      const weakAreas = Object.entries(breakdown)
        .filter(([, v]) => v.correct < v.total)
        .map(([k]) => k);

      const finalAttempt: CloudMockAttempt = {
        id: attemptId,
        userId: user.uid,
        testId: activeTest.id,
        testTitle: activeTest.title,
        module: activeTest.module,
        level: activeTest.level,
        status: 'submitted',
        answers,
        totalQuestions: total,
        correctCount: correct,
        incorrectCount: incorrect,
        percentage: pct,
        estimatedBand: band,
        sectionBreakdown: breakdown,
        weakAreas,
        startedAt,
        submittedAt: new Date().toISOString(),
      };

      await saveMockAttemptProgress(user.uid, finalAttempt);
      await refreshAttempts();

      if (['reading', 'listening', 'writing', 'speaking'].includes(activeTest.module)) {
        recordSkillScore(activeTest.module as SkillKey, band, 'Mock');
      }

      setReviewAttempt(finalAttempt);
      setReviewKey(key);
      setReviewTest(activeTest);
      setActiveTest(null);
    } catch (err) {
      console.error('Submit failed', err);
    } finally {
      setSubmitting(false);
    }
  }, [user, activeTest, attemptId, answers, startedAt, submitting, refreshAttempts, recordSkillScore]);

  // Countdown timer
  useEffect(() => {
    if (!activeTest) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeTest, handleSubmitExam]);

  const openPastAttempt = async (att: CloudMockAttempt) => {
    setLoadingReview(true);
    setReviewAttempt(att);
    setReviewTest(cloudMockTests.find((t) => t.id === att.testId) || null);
    try {
      const key = await fetchAnswerKeyAfterSubmit(att.testId);
      setReviewKey(key);
    } catch {
      setReviewKey(null);
    } finally {
      setLoadingReview(false);
    }
  };

  // --- Result Analysis Screen ---
  if (reviewAttempt) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setReviewAttempt(null);
            setReviewKey(null);
            setReviewTest(null);
          }}
          className="inline-flex items-center gap-2 text-sm text-[#4B514D] hover:text-[#1E2320] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Mock Tests
        </button>

        <section className="bg-white border border-[#E8E4DC] rounded-2xl p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFECE5] pb-5">
            <div>
              <p className="text-xs text-[#616763] capitalize">
                {reviewAttempt.module} · {reviewAttempt.level} · Submitted{' '}
                {reviewAttempt.submittedAt
                  ? new Date(reviewAttempt.submittedAt).toLocaleString()
                  : ''}
              </p>
              <h1 className="font-editorial text-3xl text-[#1E2320] mt-1">
                {reviewAttempt.testTitle}
              </h1>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#616763]">Estimated IELTS Band</p>
              <p className="font-editorial text-5xl text-[#24473B] tabular-nums">
                {reviewAttempt.estimatedBand.toFixed(1)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#FAF8F3]">
              <p className="text-xs text-[#616763]">Total Score</p>
              <p className="font-mono text-2xl font-semibold text-[#1E2320] mt-1 tabular-nums">
                {reviewAttempt.correctCount} / {reviewAttempt.totalQuestions}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#EDF4F0]">
              <p className="text-xs text-[#24473B]">Correct</p>
              <p className="font-mono text-2xl font-semibold text-[#24473B] mt-1 tabular-nums">
                {reviewAttempt.correctCount}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FDF2F2]">
              <p className="text-xs text-[#A63A3A]">Incorrect</p>
              <p className="font-mono text-2xl font-semibold text-[#A63A3A] mt-1 tabular-nums">
                {reviewAttempt.incorrectCount}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF8F3]">
              <p className="text-xs text-[#616763]">Percentage</p>
              <p className="font-mono text-2xl font-semibold text-[#1E2320] mt-1 tabular-nums">
                {reviewAttempt.percentage}%
              </p>
            </div>
          </div>

          {/* Section Breakdown */}
          {Object.keys(reviewAttempt.sectionBreakdown || {}).length > 0 && (
            <div className="space-y-2">
              <h2 className="font-editorial text-xl text-[#1E2320]">Section-wise Breakdown</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {Object.entries(reviewAttempt.sectionBreakdown).map(([sec, val]) => (
                  <div
                    key={sec}
                    className="p-3.5 rounded-xl border border-[#EFECE5] flex items-center justify-between text-sm"
                  >
                    <span className="text-[#1E2320]">{sec}</span>
                    <span className="font-mono tabular-nums text-[#24473B] font-medium">
                      {val.correct} / {val.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {reviewAttempt.weakAreas && reviewAttempt.weakAreas.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FBF4EA] text-xs text-[#6E4922] font-bangla">
              <strong>Focus areas to improve:</strong> {reviewAttempt.weakAreas.join(', ')}
            </div>
          )}
        </section>

        {/* Question-by-question answer review */}
        {loadingReview ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#616763]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading official answer key…
          </div>
        ) : reviewTest ? (
          <section className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-editorial text-2xl text-[#1E2320]">Answer Review &amp; Explanations</h2>
            <div className="divide-y divide-[#EFECE5]">
              {reviewTest.questions.map((q, idx) => {
                const userAns = (reviewAttempt.answers[q.id] || '').trim();
                const rightAns = (reviewKey?.answers?.[q.id] || '').trim();
                const isRight =
                  userAns && rightAns && userAns.toLowerCase() === rightAns.toLowerCase();
                const exp = reviewKey?.explanations?.[q.id];

                return (
                  <div key={q.id} className="py-4 space-y-2">
                    <div className="flex items-start gap-2.5">
                      {isRight ? (
                        <CheckCircle2 className="w-5 h-5 text-[#3B6D59] shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-[#A63A3A] shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 space-y-1">
                        <p className="text-xs text-[#7C827D]">
                          Q{idx + 1} · {q.section}
                        </p>
                        <p className="text-sm font-medium text-[#1E2320]">{q.prompt}</p>
                        <div className="flex flex-wrap gap-4 text-xs pt-1">
                          <span>
                            Your answer:{' '}
                            <strong className={isRight ? 'text-[#24473B]' : 'text-[#A63A3A]'}>
                              {userAns || '(Skipped)'}
                            </strong>
                          </span>
                          {rightAns && (
                            <span>
                              Correct: <strong className="text-[#24473B]">{rightAns}</strong>
                            </span>
                          )}
                        </div>
                        {exp && (
                          <div className="mt-2 p-3 rounded-lg bg-[#FAF8F3] text-xs space-y-1">
                            <p className="text-[#3F4541]">{exp.en}</p>
                            {exp.bn && <p className="font-bangla text-[#24473B]">{exp.bn}</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  // --- Active Timed Exam Runner ---
  if (activeTest) {
    const q = activeTest.questions[currentQIdx];
    const answeredCount = activeTest.questions.filter(
      (item) => (answers[item.id] || '').trim().length > 0
    ).length;

    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#E8E4DC] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-16 z-20">
          <div>
            <p className="text-xs text-[#616763] capitalize">
              {activeTest.module} · {activeTest.level}
            </p>
            <h2 className="text-sm font-semibold text-[#1E2320]">{activeTest.title}</h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs text-[#7C827D] hidden sm:inline">
              {savingDraft ? 'Saving draft…' : `${answeredCount}/${activeTest.questions.length} answered`}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums px-3 py-1 rounded-lg ${
                secondsLeft < 120
                  ? 'bg-[#FDF2F2] text-[#A63A3A]'
                  : 'bg-[#EDF4F0] text-[#24473B]'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatClock(secondsLeft)}
            </span>
            <button
              onClick={handleSubmitExam}
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Grading…' : 'Submit Exam'}
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Passage / Transcript */}
          {(activeTest.passage || activeTest.transcript) && (
            <div className="lg:col-span-6 bg-[#FFFEFB] border border-[#E8E4DC] rounded-2xl p-6 space-y-3 max-h-[65vh] overflow-y-auto">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#616763]">
                {activeTest.passage ? 'Reading Passage' : 'Listening Transcript'}
              </h3>
              <div className="font-editorial text-[17px] leading-[1.75] text-[#1E2320] whitespace-pre-line">
                {activeTest.passage || activeTest.transcript}
              </div>
            </div>
          )}

          {/* Question Area + Navigation Palette */}
          <div
            className={`${
              activeTest.passage || activeTest.transcript ? 'lg:col-span-6' : 'lg:col-span-12'
            } space-y-5`}
          >
            {q && (
              <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between text-xs text-[#616763]">
                  <span>
                    Question {currentQIdx + 1} of {activeTest.questions.length}
                  </span>
                  <span>{q.section}</span>
                </div>
                <p className="text-base font-medium text-[#1E2320] leading-relaxed">{q.prompt}</p>

                {q.type === 'mcq' || q.type === 'tfng' ? (
                  <div className="space-y-2.5">
                    {(q.options || ['TRUE', 'FALSE', 'NOT GIVEN']).map((opt) => {
                      const selected = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          onClick={() => handleAnswerChange(q.id, opt)}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#EDF4F0] border-[#24473B] text-[#1D3B31] font-medium'
                              : 'bg-white border-[#DDD8CE] text-[#3F4541] hover:bg-[#FAF8F3]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={answers[q.id] || ''}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder="Type your answer here…"
                    className="w-full px-4 py-3 rounded-xl border border-[#DDD8CE] text-sm focus:outline-none focus:border-[#24473B]"
                  />
                )}

                <div className="flex items-center justify-between pt-3 border-t border-[#EFECE5]">
                  <button
                    disabled={currentQIdx === 0}
                    onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 rounded-lg border border-[#DDD8CE] text-xs font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  {currentQIdx < activeTest.questions.length - 1 ? (
                    <button
                      onClick={() =>
                        setCurrentQIdx((i) => Math.min(activeTest.questions.length - 1, i + 1))
                      }
                      className="px-4 py-2 rounded-lg bg-[#24473B] text-white text-xs font-medium cursor-pointer"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      onClick={handleSubmitExam}
                      disabled={submitting}
                      className="px-4 py-2 rounded-lg bg-[#24473B] text-white text-xs font-medium cursor-pointer"
                    >
                      {submitting ? 'Submitting…' : 'Finish & Submit'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Question Palette */}
            <div className="bg-white border border-[#E8E4DC] rounded-xl p-4 space-y-2.5">
              <p className="text-xs font-medium text-[#616763]">Question Navigation</p>
              <div className="flex flex-wrap gap-2">
                {activeTest.questions.map((item, idx) => {
                  const answered = (answers[item.id] || '').trim().length > 0;
                  const active = idx === currentQIdx;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setCurrentQIdx(idx)}
                      className={`w-9 h-9 rounded-lg text-xs font-mono tabular-nums cursor-pointer border transition-colors ${
                        active
                          ? 'bg-[#24473B] text-white border-[#24473B]'
                          : answered
                            ? 'bg-[#EDF4F0] text-[#24473B] border-[#B4DAC7]'
                            : 'bg-white text-[#616763] border-[#DDD8CE]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filteredVolumes = ORIGINAL_VOLUMES.filter((v) => {
    if (v.module !== moduleTab) return false;
    if (levelFilter !== 'All' && v.level !== levelFilter) return false;
    return true;
  });

  const submittedAttempts = mockAttempts.filter((a) => a.status === 'submitted');

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <p className="text-xs text-[#616763] mb-1">
            Timed exams saved permanently to your account with protected official answer keys
          </p>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] leading-[1.08] text-[#1E2320]">
            Mock <span className="italic font-normal text-[#24473B]">Tests.</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
          {[
            { id: 'timed', label: 'Timed Exams' },
            { id: 'history', label: `History (${submittedAttempts.length})` },
            { id: 'originals', label: 'Originals' },
            { id: 'cambridge', label: 'Cambridge 14–21' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSection(t.id as typeof section)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === t.id ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick AI Writing & Speaking Mock Cards */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Reading', detail: 'Leveled passages + clues', icon: BookMarked, bg: '#EDF4F0', route: 'reading' as const },
          { label: 'Listening', detail: 'Audio + transcript clues', icon: Headphones, bg: '#EBF2F7', route: 'listening' as const },
          { label: 'Writing', detail: 'AI examiner band scoring', icon: PenTool, bg: '#FBF4EA', route: 'writing' as const },
          { label: 'Speaking', detail: 'Voice mock + follow-up', icon: Mic, bg: '#F5EFF7', route: 'speaking' as const },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() => setRoute(item.route)}
              className="text-left p-5 rounded-xl border border-transparent hover:border-[#D3CCC0] transition-colors cursor-pointer"
              style={{ backgroundColor: item.bg }}
            >
              <Icon className="w-5 h-5 text-[#2F3531] mb-3" />
              <div className="font-editorial text-xl text-[#1E2320]">{item.label}</div>
              <p className="text-xs text-[#525854] mt-1">{item.detail}</p>
            </button>
          );
        })}
      </section>

      {section === 'timed' && (
        <section className="space-y-4">
          {cloudMockTests.length === 0 ? (
            <div className="bg-white border border-[#E8E4DC] rounded-2xl p-10 text-center space-y-3">
              <p className="font-editorial text-2xl text-[#1E2320]">No published timed mocks yet</p>
              <p className="text-sm text-[#616763] font-bangla max-w-md mx-auto">
                {isAdmin
                  ? 'Admin Console → Content & Font থেকে এক ক্লিকেই স্টার্টার বুক ও মক টেস্ট সিড করুন, অথবা Mock Tests ট্যাবে নতুন টেস্ট তৈরি করুন।'
                  : 'An administrator will publish timed mock examinations soon. Meanwhile, practice any module card above.'}
              </p>
              {isAdmin && (
                <button
                  onClick={() => setRoute('admin')}
                  className="px-4 py-2 rounded-lg bg-[#24473B] text-white text-xs font-medium cursor-pointer"
                >
                  Open Admin Console
                </button>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {cloudMockTests.map((t) => (
                <div
                  key={t.id}
                  className="bg-white border border-[#E8E4DC] rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#616763] capitalize">
                      <span>
                        {t.module} · {t.level}
                      </span>
                      <span className="font-mono tabular-nums">{t.durationMin} min</span>
                    </div>
                    <h3 className="font-editorial text-2xl text-[#1E2320]">{t.title}</h3>
                    <p className="text-xs text-[#525854] leading-relaxed">{t.description}</p>
                    <p className="text-[11px] text-[#7C827D] tabular-nums">
                      {t.questions.length} questions · Answer key unlocks after submit
                    </p>
                  </div>
                  <button
                    onClick={() => startMockTest(t)}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] cursor-pointer"
                  >
                    Start Timed Exam
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {section === 'history' && (
        <section className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden">
          {submittedAttempts.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <History className="w-6 h-6 text-[#888E89] mx-auto" />
              <p className="text-sm text-[#616763]">
                Your submitted mock test results will appear here permanently across devices.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[560px]">
                <thead className="border-b border-[#EFECE5] text-xs text-[#616763]">
                  <tr>
                    <th className="py-3.5 px-5 font-medium">Exam</th>
                    <th className="py-3.5 px-5 font-medium">Module</th>
                    <th className="py-3.5 px-5 font-medium text-right">Score</th>
                    <th className="py-3.5 px-5 font-medium text-right">Band</th>
                    <th className="py-3.5 px-5 font-medium text-right">Date</th>
                    <th className="py-3.5 px-5 font-medium text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEE7]">
                  {submittedAttempts.map((att) => (
                    <tr key={att.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3.5 px-5 font-medium text-[#1E2320]">{att.testTitle}</td>
                      <td className="py-3.5 px-5 capitalize text-[#616763]">{att.module}</td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                        {att.correctCount}/{att.totalQuestions} ({att.percentage}%)
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#24473B] font-semibold">
                        {att.estimatedBand.toFixed(1)}
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs text-[#616763] tabular-nums">
                        {att.submittedAt ? new Date(att.submittedAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={() => openPastAttempt(att)}
                          className="text-xs font-medium text-[#24473B] hover:underline cursor-pointer"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {section === 'originals' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-4 border-b border-[#E8E4DC] sm:border-b-0">
              {(['reading', 'listening'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setModuleTab(m)}
                  className={`pb-2 text-sm font-medium capitalize border-b-2 transition-colors cursor-pointer ${
                    moduleTab === m
                      ? 'border-[#24473B] text-[#1E2320]'
                      : 'border-transparent text-[#7C827D] hover:text-[#1E2320]'
                  }`}
                >
                  {m} Originals
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
              {(['All', 'Beginner', 'Intermediate', 'IELTS Level'] as const).map((lv) => (
                <button
                  key={lv}
                  onClick={() => setLevelFilter(lv)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    levelFilter === lv ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
                  }`}
                >
                  {lv === 'All' ? 'All levels' : lv}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVolumes.map((vol) => (
              <button
                key={vol.id}
                onClick={() => setRoute(vol.module)}
                className="group text-left bg-white border border-[#E8E4DC] rounded-xl overflow-hidden hover:border-[#C7C0B2] transition-colors cursor-pointer"
              >
                <div
                  className="p-7 h-56 flex flex-col justify-between"
                  style={{ backgroundColor: vol.bg, color: vol.ink }}
                >
                  <div className="flex items-center justify-between text-xs opacity-80">
                    <span>{vol.title}</span>
                    <span>Volume {vol.vol}</span>
                  </div>
                  <div>
                    <div className="font-editorial text-4xl leading-none">{vol.level}</div>
                    <div className="mt-3 h-px w-full bg-white/25" />
                    <div className="mt-2.5 flex items-center justify-between text-xs opacity-85">
                      <span>{vol.subtitle}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
                <div className="px-5 py-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-[#1E2320]">
                    {vol.level} · {vol.module === 'reading' ? 'Reading' : 'Listening'}
                  </span>
                  <span className="text-xs font-medium text-[#24473B]">Open set</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {section === 'cambridge' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl text-[#1E2320]">Choose your Cambridge book</h2>
            <button
              onClick={() => setRoute('cambridge-finder')}
              className="text-xs font-medium text-[#24473B] hover:underline cursor-pointer"
            >
              Filter by question type →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {CAMBRIDGE_BOOKS.map((book) => (
              <button
                key={book.number}
                onClick={() => setRoute('cambridge-finder')}
                className="group text-left rounded-xl p-6 h-56 flex flex-col justify-between transition-transform hover:-translate-y-0.5 cursor-pointer"
                style={{ backgroundColor: book.toneBg, color: book.toneInk }}
              >
                <span className="text-[11px] tracking-wider opacity-80">CAMBRIDGE IELTS</span>
                <span className="font-editorial text-6xl leading-none tabular-nums">
                  {book.number}
                </span>
                <div className="text-[11px] opacity-80 flex items-center justify-between">
                  <span>{book.year}</span>
                  <span>{book.tests.length} indexed</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
