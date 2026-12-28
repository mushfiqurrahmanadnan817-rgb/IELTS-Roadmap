import { useState } from 'react';
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { recommendRoadmapApi } from '../services/ai';
import type { RouteId, SkillKey } from '../types/ielts';

const SKILL_META: Array<{ key: SkillKey; label: string; bg: string; bar: string; route: RouteId }> = [
  { key: 'listening', label: 'Listening', bg: 'bg-[#EBF2F7]', bar: 'bg-[#4A749C]', route: 'listening' },
  { key: 'reading', label: 'Reading', bg: 'bg-[#EDF4F0]', bar: 'bg-[#3B6D59]', route: 'reading' },
  { key: 'writing', label: 'Writing', bg: 'bg-[#FBF4EA]', bar: 'bg-[#A66E38]', route: 'writing' },
  { key: 'speaking', label: 'Speaking', bg: 'bg-[#F5EFF7]', bar: 'bg-[#7B5B8A]', route: 'speaking' },
];

export function RoadmapView() {
  const { state, setRoute, overallBand, updateRoadmap, updateTargetBand } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRefreshPlan = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const topMistakes = state.mistakes
        .filter((m) => !m.repaired)
        .slice(0, 4)
        .map((m) => `${m.module}: ${m.type} (${m.original})`);
      const res = await recommendRoadmapApi({
        bands: state.skillBands,
        targetBand: state.targetBand,
        topMistakes,
      });
      const validRoutes: RouteId[] = [
        'reading',
        'listening',
        'writing',
        'speaking',
        'vocabulary',
        'grammar',
      ];
      const safeTasks = res.tasks.map((t) => ({
        ...t,
        route: validRoutes.includes(t.route as RouteId) ? (t.route as RouteId) : 'reading',
      }));
      updateRoadmap(res.focusHeadline, res.weeklyAdviceBangla, safeTasks);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to refresh roadmap');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Starting Point Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#E8E4DC]">
        <div>
          <p className="text-xs text-[#616763] mb-2">
            My Roadmap · Diagnostic {state.diagnosticComplete}/4 complete
          </p>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320] text-balance">
            Your week, <span className="italic font-normal text-[#24473B]">in focus.</span>
          </h1>
          <p className="mt-2.5 text-sm text-[#525854] max-w-xl">
            {state.languageHint === 'en-bn'
              ? state.roadmapAdviceBangla
              : state.roadmapHeadline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 bg-white border border-[#DDD8CE] rounded-lg text-xs">
            <span className="text-[#616763]">Target</span>
            <select
              value={state.targetBand}
              onChange={(e) => updateTargetBand(Number(e.target.value))}
              className="font-semibold text-[#1E2320] bg-transparent cursor-pointer focus:outline-none tabular-nums"
              aria-label="Target IELTS band"
            >
              {[6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((b) => (
                <option key={b} value={b}>
                  Band {b.toFixed(1)}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleRefreshPlan}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Updating plan…' : 'Refresh study plan'}
          </button>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDF2F2] border border-[#F2CCCC] text-sm text-[#9B2C2C]">
          {error}
        </div>
      )}

      {/* Overall Band Strip */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5 flex flex-col justify-between">
          <p className="text-xs text-[#616763]">Overall Estimate</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-editorial text-4xl text-[#1E2320] tabular-nums">
              {overallBand.toFixed(1)}
            </span>
            <span className="text-xs text-[#616763] tabular-nums">
              / {state.targetBand.toFixed(1)}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#EFECE5] overflow-hidden">
            <div
              className="h-full bg-[#24473B] rounded-full transition-all"
              style={{ width: `${Math.min(100, (overallBand / 9) * 100)}%` }}
            />
          </div>
        </div>

        {SKILL_META.map((s) => {
          const val = state.skillBands[s.key];
          return (
            <button
              key={s.key}
              onClick={() => setRoute(s.route)}
              className={`text-left ${s.bg} rounded-xl p-5 flex flex-col justify-between border border-transparent hover:border-[#D5CFC2] transition-colors cursor-pointer`}
            >
              <div className="flex items-center justify-between text-xs text-[#525854]">
                <span className="font-medium">{s.label}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3B6D59]" />
              </div>
              <div className="mt-3 font-editorial text-4xl text-[#1E2320] tabular-nums">
                {val.toFixed(1)}
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-white/70 overflow-hidden">
                <div
                  className={`h-full ${s.bar} rounded-full`}
                  style={{ width: `${Math.min(100, (val / 9) * 100)}%` }}
                />
              </div>
            </button>
          );
        })}
      </section>

      {/* What to practise next */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl text-[#1E2320]">What to practise next</h2>
            <p className="text-xs text-[#616763] mt-1">{state.roadmapHeadline}</p>
          </div>
          <button
            onClick={() => setRoute('performance')}
            className="text-xs font-medium text-[#24473B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View full performance →
          </button>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl divide-y divide-[#EFECE5]">
          {state.roadmapTasks.map((task, idx) => (
            <div
              key={`${task.title}-${idx}`}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
            >
              <div className="flex items-start gap-4 min-w-0">
                <span className="font-mono text-sm text-[#7C827D] tabular-nums pt-0.5 shrink-0">
                  0{idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-[#616763] capitalize">
                    {task.module} · {task.durationMin} min
                  </p>
                  <h3 className="text-base font-semibold text-[#1E2320] mt-0.5">{task.title}</h3>
                  {state.languageHint === 'en-bn' && (
                    <p className="text-xs font-bangla text-[#525854] mt-1.5 leading-relaxed">
                      {task.reasonBangla}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setRoute(task.route)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DDD8CE] bg-white hover:bg-[#24473B] hover:text-white hover:border-[#24473B] text-xs font-medium text-[#1E2320] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
              >
                Start
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
