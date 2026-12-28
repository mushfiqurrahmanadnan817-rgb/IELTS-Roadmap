import {
  ArrowRight,
  Award,
  Bell,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Circle,
  Flame,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Shield,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { VOCAB_ITEMS } from '../data/content';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function MiniSparkline({ color, points }: { color: string; points: number[] }) {
  const vals = points.length >= 2 ? points : [5.5, 5.8, 6.0, 6.2, 6.5];
  const min = Math.min(...vals) - 0.4;
  const max = Math.max(...vals) + 0.4;
  const span = Math.max(0.5, max - min);
  const coords = vals.map((v, i) => {
    const x = (i / Math.max(1, vals.length - 1)) * 100;
    const y = 28 - ((v - min) / span) * 24;
    return `${x},${y}`;
  });
  const area = `0,30 ${coords.join(' ')} 100,30`;
  return (
    <svg viewBox="0 0 100 30" className="w-full h-8 overflow-visible" preserveAspectRatio="none">
      <polygon points={area} fill={color} fillOpacity="0.16" />
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={coords.join(' ')} />
    </svg>
  );
}

export function TodayView() {
  const { profile } = useAuth();
  const {
    state,
    setRoute,
    toggleHomework,
    overallBand,
    readingProgress,
    savedWords,
    mockAttempts,
    practiceLogs,
    notifications,
  } = useStore();

  const dailyWord = VOCAB_ITEMS[0];
  const dailyTasks = state.homework.filter((h) => h.group === 'daily');
  const completedCount = state.homework.filter((h) => h.completed).length;
  const latestProgress = Object.values(readingProgress).sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  )[0];
  const submittedMocks = mockAttempts.filter((a) => a.status === 'submitted');
  const latestNotif = notifications[0];

  const skillCards = [
    {
      key: 'listening' as const,
      label: 'Listening',
      icon: Headphones,
      color: '#38BDF8',
      score: state.skillBands.listening,
      history: state.bandHistory.listening.map((p) => p.score),
      sub: `${state.completedListeningIds.length} sets done`,
      route: 'listening' as const,
    },
    {
      key: 'reading' as const,
      label: 'Reading',
      icon: BookMarked,
      color: '#10B981',
      score: state.skillBands.reading,
      history: state.bandHistory.reading.map((p) => p.score),
      sub: `${state.completedReadingIds.length} sets done`,
      route: 'reading' as const,
    },
    {
      key: 'writing' as const,
      label: 'Writing',
      icon: PenTool,
      color: '#F59E0B',
      score: state.skillBands.writing,
      history: state.bandHistory.writing.map((p) => p.score),
      sub: `${state.writingSubmissions.length} essays scored`,
      route: 'writing' as const,
    },
    {
      key: 'speaking' as const,
      label: 'Speaking',
      icon: Mic,
      color: '#A78BFA',
      score: state.skillBands.speaking,
      history: state.bandHistory.speaking.map((p) => p.score),
      sub: `${state.speakingSubmissions.length} turns scored`,
      route: 'speaking' as const,
    },
  ];

  // Progress donut values
  const totalActivity =
    state.completedReadingIds.length +
    state.completedListeningIds.length +
    state.completedGrammarIds.length +
    state.writingSubmissions.length +
    state.speakingSubmissions.length +
    practiceLogs.length;

  const progressRows = [
    { label: 'Reading Mastery', pct: Math.min(100, Math.round((state.completedReadingIds.length / 21) * 100)), color: '#10B981' },
    { label: 'Listening Drills', pct: Math.min(100, Math.round((state.completedListeningIds.length / 17) * 100)), color: '#38BDF8' },
    { label: 'Grammar Bank', pct: Math.min(100, Math.round((state.completedGrammarIds.length / 24) * 100)), color: '#A78BFA' },
    { label: 'Vocab Notebook', pct: Math.min(100, Math.round((savedWords.length / 25) * 100)), color: '#F59E0B' },
    { label: 'Mock Readiness', pct: Math.min(100, Math.round((overallBand / Math.max(1, state.targetBand)) * 100)), color: '#38BDF8' },
  ];

  const badges = [
    { id: 'new', title: 'Started', desc: 'First session', icon: Star, color: '#38BDF8', unlocked: true },
    { id: 'streak', title: 'Consistent', desc: '3+ day streak', icon: Flame, color: '#10B981', unlocked: state.streakDays >= 3 },
    { id: 'vocab', title: 'Lexicon', desc: '5+ words saved', icon: BookOpen, color: '#A78BFA', unlocked: savedWords.length >= 5 },
    { id: 'goal', title: 'Focused', desc: '10+ drills done', icon: Target, color: '#F59E0B', unlocked: totalActivity >= 10 },
    { id: 'mock', title: 'Examiner', desc: '1+ mock done', icon: Shield, color: '#F43F5E', unlocked: submittedMocks.length >= 1 },
  ];

  const radius = 44;
  const circ = 2 * Math.PI * radius;
  const goalPct = Math.min(100, Math.round((overallBand / Math.max(1, state.targetBand)) * 100));

  return (
    <div className="space-y-7">
      {/* Sleek Hero Command Card */}
      <section className="relative overflow-hidden rounded-2xl glass-panel-strong grid lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between relative z-10">
          <div>
            <p className="text-xs font-mono tabular-nums text-[var(--text-muted)] mb-2.5">
              {profile?.accountId || 'Member'} · {profile?.proficiencyLevel || 'B2'} · Est. Band {overallBand.toFixed(1)} · Target {state.targetBand.toFixed(1)}
            </p>
            <h1 className="font-editorial text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.12] tracking-tight text-[var(--text-primary)] text-balance">
              {state.languageHint === 'en-bn' ? (
                <span className="font-bangla font-semibold">
                  স্বাগতম, {(profile?.fullName || state.studentName).split(' ')[0]}
                </span>
              ) : (
                <>
                  Good day, <span className="italic font-normal text-[#0284C7] dark:text-sky-400">{(profile?.fullName || state.studentName).split(' ')[0]}.</span>
                </>
              )}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] max-w-xl font-bangla">
              {state.languageHint === 'en-bn'
                ? 'আপনার 80×4 IELTS টেস্ট ব্যাংক, AI প্রনান্সিয়েশন কোচ, রাইটিং এক্সামিনার এবং স্পিকিং পার্টনার প্রস্তুত।'
                : 'Your 80×4 IELTS test bank, AI Pronunciation Coach, Writing Examiner, and Speaking Partner are synced and ready.'}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setRoute('test-bank')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              Open 80×4 Test Bank
            </button>
            <button
              onClick={() => setRoute('pronunciation')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-control text-[var(--text-primary)] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pronunciation Coach
            </button>
            <button
              onClick={() => setRoute('roadmap')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#0284C7] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Roadmap <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-[240px]">
          <img
            src="/src/assets/images/hero_dashboard_study_1798468743646.jpg"
            alt="Modern minimalist study desk at dusk with notebook, fountain pen, and headphones"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--surface-canvas)]/90 via-transparent to-transparent hidden lg:block" />
        </div>
      </section>

      {latestNotif && (
        <section className="glass-panel rounded-xl px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <Bell className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-primary)] font-bangla truncate">{latestNotif.title}</p>
              <p className="text-xs text-[var(--text-secondary)] font-bangla truncate">{latestNotif.message}</p>
            </div>
          </div>
          {latestNotif.linkRoute && (
            <button
              onClick={() => setRoute(latestNotif.linkRoute!)}
              className="text-xs font-medium text-[#0284C7] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open →
            </button>
          )}
        </section>
      )}

      {/* 4 Sparkline KPI Skill Cards (Matching Reference Screenshot 1) */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {skillCards.map((sc) => {
          const Icon = sc.icon;
          return (
            <button
              key={sc.key}
              onClick={() => setRoute(sc.route)}
              className="text-left glass-panel glass-interactive rounded-2xl p-5 flex flex-col gap-3 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${sc.color}22`, color: sc.color }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">{sc.sub}</span>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">{sc.label}</p>
                <p className="font-editorial text-3xl text-[var(--text-primary)] tabular-nums mt-0.5">
                  {sc.score.toFixed(1)}
                </p>
              </div>
              <MiniSparkline color={sc.color} points={sc.history} />
            </button>
          );
        })}
      </section>

      {/* Middle Row: Donut Summary + Progress Overview + Weekly Streak */}
      <section className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Donut Target Gauge */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 flex flex-col items-center justify-center gap-4 text-center">
          <p className="text-xs font-medium text-[var(--text-muted)] self-start">Target Band Progress</p>
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
              <circle cx="55" cy="55" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="10" />
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - goalPct / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-editorial text-3xl tabular-nums text-[var(--text-primary)]">
                {overallBand.toFixed(1)}
              </span>
              <span className="text-[10.5px] font-mono text-[var(--text-muted)]">
                Goal {state.targetBand.toFixed(1)}
              </span>
            </div>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {goalPct}% toward target · {state.xp.toLocaleString()} XP total
          </p>
        </div>

        {/* Horizontal Progress Overview Bars */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 space-y-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Progress Overview</p>
          <div className="space-y-3.5">
            {progressRows.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{row.label}</span>
                  <span className="font-mono tabular-nums text-[var(--text-primary)]">{row.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.max(row.pct > 0 ? 4 : 0, row.pct)}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mon–Sun Streak + Continue */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[var(--text-muted)]">Weekly Consistency</p>
              <Flame className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-editorial text-4xl tabular-nums text-[var(--text-primary)]">
                {state.streakDays}
              </span>
              <span className="text-xs text-[var(--text-muted)]">day streak</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 mt-4 text-center">
              {WEEKDAYS.map((wd, idx) => {
                const active = idx < Math.min(7, state.streakDays || 1);
                return (
                  <div key={wd} className="space-y-1">
                    <div className="text-[10px] font-mono text-[var(--text-muted)]">{wd}</div>
                    <div
                      className={`h-7 rounded-full flex items-center justify-center text-xs ${
                        active
                          ? 'bg-emerald-500 text-white'
                          : 'bg-black/5 dark:bg-white/10 text-[var(--text-muted)]'
                      }`}
                    >
                      {active ? '✓' : '·'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => setRoute(latestProgress ? 'library' : 'mocks')}
            className="w-full py-2.5 px-4 rounded-xl glass-control hover:bg-black/5 dark:hover:bg-white/10 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            {latestProgress ? `Resume: ${latestProgress.bookTitle}` : 'Start Full Mock Exam'}
          </button>
        </div>
      </section>

      {/* Bottom Row: Daily Practice Checklist + Daily Word + Achievements Badges */}
      <section className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--glass-border-subtle)] pb-3">
            <div>
              <h2 className="font-editorial text-xl text-[var(--text-primary)]">Daily Practice Plan</h2>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                {completedCount}/{state.homework.length} complete · {submittedMocks.length} cloud mocks
              </p>
            </div>
            <button onClick={() => setRoute('homework')} className="text-xs text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer">
              All →
            </button>
          </div>
          <div className="divide-y divide-[var(--glass-border-subtle)]">
            {dailyTasks.map((task) => (
              <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                <button
                  onClick={() => toggleHomework(task.id)}
                  className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className={`text-xs font-medium ${task.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                      {task.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">{task.targetMin} min · {task.detail}</p>
                  </div>
                </button>
                <button onClick={() => setRoute(task.route)} className="text-xs text-[#0284C7] dark:text-sky-400 shrink-0 cursor-pointer">
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          {/* Today's Word */}
          <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--text-muted)]">Daily Word · Click any English word anywhere</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-editorial text-2xl text-[var(--text-primary)]">{dailyWord.word}</span>
                <span className="text-xs font-bangla text-emerald-600 dark:text-emerald-400">{dailyWord.bangla}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1 truncate">“{dailyWord.example}”</p>
            </div>
            <button
              onClick={() => setRoute('vocabulary')}
              className="px-3.5 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-medium shrink-0 cursor-pointer"
            >
              Vocab Lab
            </button>
          </div>

          {/* Badges & Achievements (Matching Reference Screenshot 1) */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" /> Badges &amp; Achievements
              </h2>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                {badges.filter((b) => b.unlocked).length}/{badges.length} unlocked
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {badges.map((b) => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl p-2.5 text-center space-y-1.5 border ${
                      b.unlocked
                        ? 'border-white/15 bg-white/50 dark:bg-white/[0.04]'
                        : 'border-transparent bg-black/[0.03] dark:bg-white/[0.02] opacity-45'
                    }`}
                  >
                    <div
                      className="w-8 h-8 rounded-lg mx-auto flex items-center justify-center"
                      style={{ backgroundColor: `${b.color}22`, color: b.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <p className="text-[10.5px] font-medium text-[var(--text-primary)] truncate">{b.title}</p>
                    <p className="text-[9.5px] text-[var(--text-muted)] truncate">{b.unlocked ? 'Unlocked' : 'Locked'}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
