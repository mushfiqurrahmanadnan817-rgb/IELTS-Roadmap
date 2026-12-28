import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Lock, ShieldCheck } from 'lucide-react';
import { CEFR_SYLLABUS } from '../data/englishEcosystem';
import { useStore } from '../context/StoreContext';
import type { CefrLevel } from '../types/ielts';

export function CefrHubView() {
  const { state, overallBand, mockAttempts, setRoute } = useStore();

  const recommendedLevel: CefrLevel = useMemo(() => {
    if (overallBand >= 8.5) return 'C2';
    if (overallBand >= 7.5) return 'C1';
    if (overallBand >= 7.0) return 'B2+';
    if (overallBand >= 6.0) return 'B2';
    if (overallBand >= 4.5) return 'B1';
    if (overallBand >= 3.5) return 'A2';
    return 'A1';
  }, [overallBand]);

  const [selected, setSelected] = useState<CefrLevel>(recommendedLevel);
  const current = CEFR_SYLLABUS.find((s) => s.level === selected) || CEFR_SYLLABUS[0];

  const submittedMocks = mockAttempts.filter((a) => a.status === 'submitted').length;
  const openMistakes = state.mistakes.filter((m) => !m.repaired).length;
  const evidenceMet = overallBand >= current.minBandForEntry;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="border-b border-[#E8E4DC] pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6660]">
              Structured Curriculum
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#1E2421]">
              CEFR Levels <em className="font-normal italic text-[#24473B]">&amp; Roadmap.</em>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#5C6660]">
              Progress systematically from A1 Beginner through B2+ Upper-Intermediate to C2 Proficiency.
              Level recommendations follow verified practice and mock evidence—never auto-promoted without proof.
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE5DF] bg-[#F1F5F2] px-4 py-3 text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6660]">
              Current Estimate
            </div>
            <div className="mt-0.5 flex items-baseline justify-end gap-2">
              <span className="font-mono text-2xl font-bold text-[#24473B]">{recommendedLevel}</span>
              <span className="font-mono text-xs text-[#5C6660]">Band {overallBand.toFixed(1)}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Level Selector Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CEFR_SYLLABUS.map((item) => {
          const isCurrent = item.level === selected;
          const isRec = item.level === recommendedLevel;
          return (
            <button
              key={item.level}
              type="button"
              onClick={() => setSelected(item.level)}
              className={`shrink-0 rounded-xl border px-4 py-3 text-left transition ${
                isCurrent
                  ? 'border-[#24473B] bg-[#24473B] text-white'
                  : 'border-[#E8E4DC] bg-white text-[#1E2421] hover:border-[#24473B]/40'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-base font-bold">{item.level}</span>
                {isRec && (
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      isCurrent ? 'text-[#CBE0D6]' : 'text-[#24473B]'
                    }`}
                  >
                    You
                  </span>
                )}
              </div>
              <div className={`mt-0.5 text-xs ${isCurrent ? 'text-white/80' : 'text-[#5C6660]'}`}>
                {item.category}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Syllabus Panel */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 rounded-2xl border border-[#E8E4DC] bg-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8E4DC] pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-2xl font-bold text-[#24473B]">{current.level}</span>
                <h2 className="font-serif text-2xl font-semibold text-[#1E2421]">{current.category}</h2>
              </div>
              <p className="mt-1 font-mono text-xs text-[#5C6660]">{current.bandRange}</p>
            </div>
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                evidenceMet
                  ? 'border-[#CBE0D6] bg-[#F1F5F2] text-[#24473B]'
                  : 'border-[#E8D5B5] bg-[#FDF7EC] text-[#7A5318]'
              }`}
            >
              {evidenceMet ? <ShieldCheck className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {evidenceMet ? 'Evidence Ready' : `Target Band ${current.minBandForEntry.toFixed(1)}+`}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[15px] leading-relaxed text-[#1E2421]">{current.summary}</p>
            {state.languageHint === 'en-bn' && (
              <p className="font-bangla text-sm leading-relaxed text-[#4E5A53]">
                {current.summaryBangla}
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6660]">
              Core Skills Checklist
            </h3>
            <ul className="mt-3 space-y-2.5">
              {current.coreSkills.map((skill, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-xl border border-[#EFECE6] bg-[#FAF9F6] px-4 py-3 text-sm text-[#1E2421]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#24473B]" />
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6660]">
              Recommended Modules for {current.level}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {current.recommendedRoutes.map((link) => (
                <button
                  key={link.route + link.label}
                  type="button"
                  onClick={() => setRoute(link.route)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#24473B] bg-[#24473B] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#1B372D]"
                >
                  {link.label}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Evidence & Promotion Gate Card */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-6">
            <div className="flex items-center gap-2 text-[#24473B]">
              <Compass className="h-4 w-4" />
              <h3 className="font-serif text-lg font-semibold text-[#1E2421]">
                Promotion Criteria
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5C6660]">
              To ensure authentic progress, the platform never promotes you solely for opening lessons.
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#1E2421]">
              {current.promotionCriteria.map((c, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#24473B]" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E8E4DC] bg-[#FAF9F6] p-6">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6660]">
              Your Recorded Evidence
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-2">
                <dt className="text-[#5C6660]">Reading drills done</dt>
                <dd className="font-mono font-semibold text-[#1E2421]">
                  {state.completedReadingIds.length}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-2">
                <dt className="text-[#5C6660]">Listening drills done</dt>
                <dd className="font-mono font-semibold text-[#1E2421]">
                  {state.completedListeningIds.length}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-2">
                <dt className="text-[#5C6660]">Grammar topics done</dt>
                <dd className="font-mono font-semibold text-[#1E2421]">
                  {state.completedGrammarIds.length}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-2">
                <dt className="text-[#5C6660]">Submitted mocks</dt>
                <dd className="font-mono font-semibold text-[#1E2421]">{submittedMocks}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5C6660]">Open mistakes to repair</dt>
                <dd className="font-mono font-semibold text-[#9B3B2E]">{openMistakes}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setRoute('performance')}
              className="mt-5 w-full rounded-lg border border-[#E8E4DC] bg-white px-4 py-2.5 text-xs font-medium text-[#1E2421] transition hover:border-[#24473B]"
            >
              Open Full Performance Analytics
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
