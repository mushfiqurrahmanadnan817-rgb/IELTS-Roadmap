import { useMemo, useState } from 'react';
import { ArrowRight, Flame, ShieldAlert, Target, TrendingUp } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { CefrLevel, RouteId, SkillKey } from '../types/ielts';

const SKILLS: Array<{ key: SkillKey; label: string; color: string; softBg: string }> = [
  { key: 'listening', label: 'Listening', color: '#4A749C', softBg: '#EBF2F7' },
  { key: 'reading', label: 'Reading', color: '#3B6D59', softBg: '#EDF4F0' },
  { key: 'writing', label: 'Writing', color: '#A66E38', softBg: '#FBF4EA' },
  { key: 'speaking', label: 'Speaking', color: '#7B5B8A', softBg: '#F5EFF7' },
];

function bandToCefr(band: number): CefrLevel {
  if (band >= 8.5) return 'C2';
  if (band >= 7.5) return 'C1';
  if (band >= 7.0) return 'B2+';
  if (band >= 6.0) return 'B2';
  if (band >= 4.5) return 'B1';
  if (band >= 3.5) return 'A2';
  return 'A1';
}

export function PerformanceView() {
  const {
    state,
    activeTrack,
    setActiveTrack,
    practiceLogs,
    mockAttempts,
    savedWords,
    overallBand,
    setRoute,
  } = useStore();
  const [activeSkill, setActiveSkill] = useState<SkillKey>('writing');

  const hasWritingEval = state.writingSubmissions.length > 0;
  const hasSpeakingEval = state.speakingSubmissions.length > 0;

  // Enforce strict assessment honesty: never label Band 8 or 9 from MCQ scores alone
  const cappedDisplayBand =
    overallBand >= 8.0 && (!hasWritingEval || !hasSpeakingEval) ? 7.5 : overallBand;
  const estimatedCefr = bandToCefr(cappedDisplayBand);

  const submittedMocks = mockAttempts.filter((a) => a.status === 'submitted');
  const avgMockPct =
    submittedMocks.length > 0
      ? Math.round(
          submittedMocks.reduce((acc, m) => acc + (m.percentage || 0), 0) / submittedMocks.length
        )
      : null;
  const repairedCount = state.mistakes.filter((m) => m.repaired).length;

  // Aggregate real Smart Progress Tracker stats across practiceLogs + mockAttempts
  const tracker = useMemo(() => {
    const now = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const monthMs = 30 * 24 * 60 * 60 * 1000;

    let totalAttempted = 0;
    let totalCorrect = 0;
    let totalTimeSec = 0;
    let weeklyQs = 0;
    let monthlyQs = 0;
    const byModule: Record<string, { q: number; correct: number; time: number }> = {
      reading: { q: 0, correct: 0, time: 0 },
      listening: { q: 0, correct: 0, time: 0 },
      grammar: { q: 0, correct: 0, time: 0 },
      vocabulary: { q: 0, correct: 0, time: 0 },
    };

    practiceLogs.forEach((log) => {
      totalAttempted += log.totalQuestions;
      totalCorrect += log.correctCount;
      totalTimeSec += log.durationSec;
      const age = now - new Date(log.createdAt).getTime();
      if (age <= weekMs) weeklyQs += log.totalQuestions;
      if (age <= monthMs) monthlyQs += log.totalQuestions;
      if (!byModule[log.module]) byModule[log.module] = { q: 0, correct: 0, time: 0 };
      byModule[log.module].q += log.totalQuestions;
      byModule[log.module].correct += log.correctCount;
      byModule[log.module].time += log.durationSec;
    });

    submittedMocks.forEach((m) => {
      totalAttempted += m.totalQuestions || 0;
      totalCorrect += m.correctCount || 0;
      const age = now - new Date(m.submittedAt || m.startedAt).getTime();
      if (age <= weekMs) weeklyQs += m.totalQuestions || 0;
      if (age <= monthMs) monthlyQs += m.totalQuestions || 0;
    });

    const accuracyPct =
      totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : null;
    const avgSecPerQ =
      totalAttempted > 0 && totalTimeSec > 0 ? Math.round(totalTimeSec / totalAttempted) : null;

    return {
      totalAttempted,
      totalCorrect,
      totalIncorrect: Math.max(0, totalAttempted - totalCorrect),
      accuracyPct,
      avgSecPerQ,
      weeklyQs,
      monthlyQs,
      byModule,
    };
  }, [practiceLogs, submittedMocks]);

  // Separate 6-Skill Assessment Engine (L, R, W, S, Grammar, Vocabulary)
  const sixSkills = useMemo(() => {
    const grammarPct =
      tracker.byModule.grammar.q > 0
        ? Math.round((tracker.byModule.grammar.correct / tracker.byModule.grammar.q) * 100)
        : Math.min(85, Math.round((state.completedGrammarIds.length / 20) * 100));
    const grammarBand =
      grammarPct >= 88 ? 8.0 : grammarPct >= 75 ? 7.0 : grammarPct >= 60 ? 6.5 : 5.5;

    const vocabCount = savedWords.length + state.savedVocabIds.length;
    const vocabBand = vocabCount >= 40 ? 7.5 : vocabCount >= 20 ? 7.0 : vocabCount >= 8 ? 6.5 : 5.5;

    return [
      {
        label: 'Listening',
        band: state.skillBands.listening,
        cefr: bandToCefr(state.skillBands.listening),
        note: `${tracker.byModule.listening.q || state.completedListeningIds.length} drills/Qs logged`,
        route: 'listening' as RouteId,
      },
      {
        label: 'Reading',
        band: state.skillBands.reading,
        cefr: bandToCefr(state.skillBands.reading),
        note: `${tracker.byModule.reading.q || state.completedReadingIds.length} drills/Qs logged`,
        route: 'reading' as RouteId,
      },
      {
        label: 'Writing',
        band: state.skillBands.writing,
        cefr: bandToCefr(state.skillBands.writing),
        note: hasWritingEval
          ? `${state.writingSubmissions.length} IELTS criteria eval(s)`
          : 'Needs AI Writing evaluation',
        route: 'writing' as RouteId,
      },
      {
        label: 'Speaking',
        band: state.skillBands.speaking,
        cefr: bandToCefr(state.skillBands.speaking),
        note: hasSpeakingEval
          ? `${state.speakingSubmissions.length} IELTS criteria eval(s)`
          : 'Needs AI Speaking evaluation',
        route: 'speaking' as RouteId,
      },
      {
        label: 'Grammar',
        band: grammarBand,
        cefr: bandToCefr(grammarBand),
        note: `${state.completedGrammarIds.length}/24 lessons · ${grammarPct}% mastery`,
        route: 'grammar' as RouteId,
      },
      {
        label: 'Vocabulary',
        band: vocabBand,
        cefr: bandToCefr(vocabBand),
        note: `${vocabCount} saved words in notebook`,
        route: 'vocabulary' as RouteId,
      },
    ];
  }, [
    tracker,
    state.skillBands,
    state.completedGrammarIds.length,
    state.completedListeningIds.length,
    state.completedReadingIds.length,
    state.savedVocabIds.length,
    state.writingSubmissions.length,
    state.speakingSubmissions.length,
    savedWords.length,
    hasWritingEval,
    hasSpeakingEval,
  ]);

  const weakestSkill = [...sixSkills].sort((a, b) => a.band - b.band)[0];
  const recommendedTrack = cappedDisplayBand >= 7.5 ? 'track-b' : 'track-a';

  const series = state.bandHistory[activeSkill];
  const latestWriting = state.writingSubmissions[0];
  const activeMeta = SKILLS.find((s) => s.key === activeSkill)!;

  // Build SVG line chart coordinates
  const chartW = 680;
  const chartH = 220;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const minY = 4.0;
  const maxY = 9.0;

  const points = series.map((pt, idx) => {
    const x =
      series.length === 1 ? padL + plotW / 2 : padL + (idx / (series.length - 1)) * plotW;
    const y = padT + (1 - (pt.score - minY) / (maxY - minY)) * plotH;
    return { x, y, ...pt };
  });
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <p className="text-xs text-[#616763] dark:text-slate-400 mb-1">
            Personalized CEFR &amp; IELTS Assessment Engine
          </p>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] leading-[1.08] text-[#1E2320] dark:text-slate-100">
            your <span className="italic font-normal text-[#24473B] dark:text-emerald-400">performance.</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setRoute('cefr-hub')}
            className="px-4 py-2 rounded-xl border border-[#24473B] dark:border-emerald-400 text-[#24473B] dark:text-emerald-300 bg-[#EDF4F0]/80 dark:bg-emerald-500/15 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            CEFR {estimatedCefr} Hub
          </button>
          <button
            onClick={() => setRoute('band-calculator')}
            className="px-4 py-2 rounded-xl bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Band Calculator
          </button>
          <button
            onClick={() => setRoute('mocks')}
            className="px-4 py-2 rounded-xl glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse Mock Tests
          </button>
        </div>
      </div>

      {/* Overall Score & Smart Progress KPI Strip */}
      <section className="glass-panel-strong rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#616763] dark:text-slate-400">Estimated overall band</p>
            <div className="font-editorial text-5xl text-[#1E2320] dark:text-slate-100 tabular-nums mt-1">
              {cappedDisplayBand.toFixed(1)}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#616763] dark:text-slate-400">Target band</p>
            <div className="font-editorial text-3xl text-[#24473B] dark:text-emerald-400 tabular-nums mt-1">
              {state.targetBand.toFixed(1)}
            </div>
          </div>
        </div>

        <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#B6894A] dark:bg-amber-400 rounded-full transition-all"
            style={{ width: `${Math.min(100, (cappedDisplayBand / 9) * 100)}%` }}
          />
        </div>

        <p className="text-xs text-[#616763] dark:text-slate-400 tabular-nums">
          Gap to target: {Math.max(0, state.targetBand - cappedDisplayBand).toFixed(1)} band · CEFR Estimate:{' '}
          <span className="font-mono font-semibold text-[#24473B] dark:text-emerald-400">
            {estimatedCefr}
          </span>{' '}
          (practice estimate — not an official IELTS score)
        </p>

        {(!hasWritingEval || !hasSpeakingEval) && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF7EC] dark:bg-amber-950/35 border border-[#E8D5B5] dark:border-amber-700/40 text-xs text-[#7A5119] dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              <strong>Assessment Guardrail:</strong> Students are never labeled Band 8.0–9.0 from MCQ scores alone. Submit at least one Writing and Speaking evaluation using official IELTS criteria to unlock full Band 8–9 certification estimates.
            </p>
          </div>
        )}

        <div className="pt-4 border-t border-[var(--glass-border-subtle)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <p className="text-[#616763] dark:text-slate-400">Questions Attempted</p>
            <p className="font-mono text-lg font-semibold text-[#1E2320] dark:text-slate-100 mt-0.5 tabular-nums">
              {tracker.totalAttempted}
            </p>
          </div>
          <div>
            <p className="text-[#616763] dark:text-slate-400">Correct / Wrong</p>
            <p className="font-mono text-lg font-semibold mt-0.5 tabular-nums">
              <span className="text-[#2D5F4B] dark:text-emerald-400">{tracker.totalCorrect}</span>
              <span className="text-[#888E89]"> / </span>
              <span className="text-[#A63A3A] dark:text-rose-400">{tracker.totalIncorrect}</span>
            </p>
          </div>
          <div>
            <p className="text-[#616763] dark:text-slate-400">Accuracy &amp; Pace</p>
            <p className="font-mono text-lg font-semibold text-[#1E2320] dark:text-slate-100 mt-0.5 tabular-nums">
              {tracker.accuracyPct !== null ? `${tracker.accuracyPct}%` : avgMockPct !== null ? `${avgMockPct}%` : '—'}
              {tracker.avgSecPerQ ? <span className="text-xs font-normal text-[#616763]"> · {tracker.avgSecPerQ}s/Q</span> : null}
            </p>
          </div>
          <div>
            <p className="text-[#616763] dark:text-slate-400 inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#A66E38]" /> Daily Streak
            </p>
            <p className="font-mono text-lg font-semibold text-[#1E2320] dark:text-slate-100 mt-0.5 tabular-nums">
              {state.streakDays} days
            </p>
          </div>
          <div>
            <p className="text-[#616763] dark:text-slate-400">Weekly / Monthly Qs</p>
            <p className="font-mono text-lg font-semibold text-[#1E2320] dark:text-slate-100 mt-0.5 tabular-nums">
              {tracker.weeklyQs} / {tracker.monthlyQs}
            </p>
          </div>
          <div>
            <p className="text-[#616763] dark:text-slate-400">Saved Vocab / Fixes</p>
            <p className="font-mono text-lg font-semibold text-[#24473B] dark:text-emerald-400 mt-0.5 tabular-nums">
              {savedWords.length} / {repairedCount}
            </p>
          </div>
        </div>
      </section>

      {/* Personalized Next-Step Recommendation */}
      <section className="glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#24473B] dark:text-emerald-400 inline-flex items-center gap-1.5">
            <Target className="w-4 h-4" />
            Personalized Recommendation
          </p>
          <p className="text-sm text-[#1E2320] dark:text-slate-100">
            Weakest skill right now: <strong>{weakestSkill.label} ({weakestSkill.band.toFixed(1)} · {weakestSkill.cefr})</strong>.
            Recommended track:{' '}
            <strong>{recommendedTrack === 'track-b' ? 'Track B (Band 8.0–9.0)' : 'Track A (Band 6.0–7.5)'}</strong>.
          </p>
          {activeTrack !== recommendedTrack && (
            <button
              onClick={() => setActiveTrack(recommendedTrack)}
              className="text-xs font-medium text-[#24473B] dark:text-emerald-400 underline cursor-pointer"
            >
              Switch active track to {recommendedTrack === 'track-b' ? 'Track B (8.0–9.0)' : 'Track A (6.0–7.5)'}
            </button>
          )}
        </div>
        <button
          onClick={() => setRoute(weakestSkill.route)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-medium shrink-0 cursor-pointer"
        >
          Practice {weakestSkill.label} now
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* 6-Skill CEFR & IELTS Assessment Breakdown */}
      <section className="space-y-3">
        <h2 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100 inline-flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#24473B] dark:text-emerald-400" />
          Six-Skill Assessment Breakdown
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sixSkills.map((sk) => (
            <button
              key={sk.label}
              onClick={() => setRoute(sk.route)}
              className="text-left glass-panel rounded-2xl p-5 hover:border-[#24473B]/40 transition-colors space-y-2.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1E2320] dark:text-slate-100">{sk.label}</span>
                <span className="font-mono font-bold text-[#24473B] dark:text-emerald-400">
                  CEFR {sk.cefr}
                </span>
              </div>
              <div className="font-editorial text-4xl text-[#1E2320] dark:text-slate-100 tabular-nums">
                {sk.band.toFixed(1)}
              </div>
              <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#24473B] dark:bg-emerald-400"
                  style={{ width: `${(sk.band / 9) * 100}%` }}
                />
              </div>
              <p className="text-[11.5px] text-[#616763] dark:text-slate-400">{sk.note}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Band Progression Line Chart */}
      <section className="glass-panel rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100">
              Band progression
            </h2>
            <p className="text-xs text-[#616763] dark:text-slate-400 mt-0.5">
              {activeMeta.label} trend across recent mocks and drills
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 glass-control rounded-xl self-start">
            {SKILLS.map((s) => (
              <button
                key={s.key}
                onClick={() => setActiveSkill(s.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeSkill === s.key
                    ? 'bg-[#24473B] text-white dark:bg-emerald-500 dark:text-slate-950'
                    : 'text-[#616763] dark:text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full min-w-[460px] h-auto">
            {[4, 5, 6, 7, 8, 9].map((tick) => {
              const y = padT + (1 - (tick - minY) / (maxY - minY)) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.1"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="currentColor"
                    fillOpacity="0.55"
                    className="tabular-nums"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}
            <path
              d={pathD}
              fill="none"
              stroke={activeMeta.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.map((p) => (
              <g key={p.attempt}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  fill="#FFFFFF"
                  stroke={activeMeta.color}
                  strokeWidth="2.5"
                />
                <text
                  x={p.x}
                  y={p.y - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="currentColor"
                  fontWeight="600"
                >
                  {p.score.toFixed(1)}
                </text>
                <text
                  x={p.x}
                  y={chartH - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="currentColor"
                  fillOpacity="0.55"
                >
                  {p.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </section>

      {/* Writing Breakdown + History */}
      {latestWriting && (
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100">
                Writing breakdown
              </h2>
              <span className="text-xs text-[#616763] dark:text-slate-400 tabular-nums">
                Latest: Band {latestWriting.evaluation.overallBand.toFixed(1)}
              </span>
            </div>
            {[
              { label: latestWriting.evaluation.criteria.taskAchievement.label, score: latestWriting.evaluation.criteria.taskAchievement.score, color: '#A66E38' },
              { label: 'Coherence & Cohesion', score: latestWriting.evaluation.criteria.coherence.score, color: '#4A749C' },
              { label: 'Lexical Resource', score: latestWriting.evaluation.criteria.lexical.score, color: '#3B6D59' },
              { label: 'Grammatical Range & Accuracy', score: latestWriting.evaluation.criteria.grammar.score, color: '#7B5B8A' },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#3F4541] dark:text-slate-200 font-medium">{row.label}</span>
                  <span className="font-mono font-semibold text-[#1E2320] dark:text-slate-100 tabular-nums">
                    {row.score.toFixed(1)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(row.score / 9) * 100}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100">
                Your Writing work
              </h2>
              <button
                onClick={() => setRoute('writing')}
                className="text-xs font-medium text-[#24473B] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                New draft →
              </button>
            </div>
            <div className="divide-y divide-[var(--glass-border-subtle)]">
              {state.writingSubmissions.slice(0, 4).map((ws) => (
                <div key={ws.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1E2320] dark:text-slate-100 truncate">
                      {ws.taskType} · {ws.wordCount} words
                    </p>
                    <p className="text-xs text-[#616763] dark:text-slate-400 truncate">
                      {ws.prompt}
                    </p>
                  </div>
                  <span className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100 tabular-nums shrink-0">
                    {ws.evaluation.overallBand.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
