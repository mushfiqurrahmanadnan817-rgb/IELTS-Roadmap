import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, TrendingDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { RouteId } from '../types/ielts';

function routeForMistakeModule(moduleName: string): { label: string; route: RouteId } {
  const m = moduleName.toLowerCase();
  if (m === 'reading') return { label: 'Reading Practice', route: 'reading' };
  if (m === 'listening') return { label: 'Listening Practice', route: 'listening' };
  if (m === 'writing') return { label: 'Writing Studio', route: 'writing' };
  if (m === 'speaking') return { label: 'Speaking Studio', route: 'speaking' };
  return { label: 'Grammar Lessons', route: 'grammar' };
}

export function MistakesView() {
  const { state, toggleMistakeRepaired, setRoute } = useStore();
  const [filter, setFilter] = useState<'all' | 'open' | 'repaired'>('all');

  const visible = state.mistakes.filter((m) => {
    if (filter === 'open') return !m.repaired;
    if (filter === 'repaired') return m.repaired;
    return true;
  });

  // Real Personal Weakness Report computed strictly from logged mistakes
  const weaknessReport = useMemo(() => {
    const counts = new Map<string, { count: number; open: number; module: string }>();
    state.mistakes.forEach((m) => {
      const key = m.type || 'General';
      const existing = counts.get(key) || { count: 0, open: 0, module: m.module };
      existing.count += 1;
      if (!m.repaired) existing.open += 1;
      counts.set(key, existing);
    });
    return Array.from(counts.entries())
      .map(([type, info]) => ({ type, ...info }))
      .sort((a, b) => b.open - a.open || b.count - a.count)
      .slice(0, 6);
  }, [state.mistakes]);

  const maxCount = weaknessReport[0]?.count || 1;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320]">
            Mistakes &amp; <span className="italic font-normal text-[#A66E38]">Repairs.</span>
          </h1>
          <p className="text-sm text-[#525854] mt-1.5 tabular-nums">
            Every error from Writing, Speaking, Reading, Listening, and Grammar Diagnostic is tracked here.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
          {(['all', 'open', 'repaired'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                filter === f ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Personal Grammar & Skill Weakness Report */}
      {weaknessReport.length > 0 && (
        <section className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl text-[#1E2320] flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-[#A66E38]" />
                Personal Weakness Report
              </h2>
              <p className="text-xs text-[#616763] mt-0.5">
                Computed directly from your logged errors across modules. Focus on your top recurring category first.
              </p>
            </div>
            <button
              onClick={() => setRoute(routeForMistakeModule(weaknessReport[0].module).route)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] cursor-pointer whitespace-nowrap"
            >
              Train {routeForMistakeModule(weaknessReport[0].module).label}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {weaknessReport.map((item) => (
              <div
                key={item.type}
                className="rounded-xl border border-[#EFECE5] bg-[#FAF9F6] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1E2320] leading-snug">{item.type}</span>
                  <span className="font-mono font-bold text-[#A66E38] shrink-0">
                    {item.open} open
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#E8E4DC] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#A66E38]"
                    style={{ width: `${Math.round((item.count / maxCount) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#616763]">
                  <span className="capitalize">{item.module}</span>
                  <span className="tabular-nums">{item.count} total logged</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {visible.length === 0 ? (
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-10 text-center text-sm text-[#616763]">
          No mistakes in this view right now. Keep practicing to build your personal repair log.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((m) => (
            <div
              key={m.id}
              className="bg-white border border-[#E8E4DC] rounded-xl p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-5"
            >
              <div className="space-y-2.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#616763]">
                  <span className="capitalize font-medium text-[#1E2320]">{m.module}</span>
                  <span>·</span>
                  <span>{m.type}</span>
                  <span>·</span>
                  <span>{m.source}</span>
                  <span>·</span>
                  <span className="tabular-nums">{m.createdAt}</span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-sm pt-1">
                  <div className="p-3 rounded-lg bg-[#FDF5F5] text-[#8E2A2A]">
                    <p className="text-[11px] opacity-75 mb-0.5">Before</p>
                    <p>{m.original}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#EDF4F0] text-[#1D3B31]">
                    <p className="text-[11px] opacity-75 mb-0.5">Repair</p>
                    <p className="font-medium">{m.corrected}</p>
                  </div>
                </div>

                <p className="text-xs text-[#525854] leading-relaxed">{m.explanation}</p>
                {state.languageHint === 'en-bn' && (
                  <p className="text-xs font-bangla text-[#24473B]">{m.explanationBangla}</p>
                )}
              </div>

              <button
                onClick={() => toggleMistakeRepaired(m.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  m.repaired
                    ? 'bg-[#EDF4F0] border-[#BBD6C8] text-[#1D3B31]'
                    : 'bg-white border-[#DDD8CE] text-[#1E2320] hover:bg-[#24473B] hover:text-white'
                }`}
              >
                {m.repaired ? <RotateCcw className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                {m.repaired ? 'Repaired' : 'Mark repaired'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
