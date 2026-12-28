import { useMemo, useState } from 'react';
import { BookOpen, Sparkles, Volume2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const CATEGORIES = [
  'All',
  'Academic Task 1',
  'Academic Task 2',
  'Speaking Part 2',
  'Speaking Part 3',
  'Reading Breakdown',
  'Listening Breakdown',
] as const;

export function ModelAnswersView() {
  const { cloudModelAnswers, state } = useStore();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(
    () =>
      cloudModelAnswers.filter((m) =>
        category === 'All' ? true : m.category === category
      ),
    [cloudModelAnswers, category]
  );

  const [selectedId, setSelectedId] = useState<string>(cloudModelAnswers[0]?.id || '');
  const active = filtered.find((m) => m.id === selectedId) || filtered[0];

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.96;
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="border-b border-[#E8E4DC] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6660]">
          Annotated Library
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#1E2421]">
          Model Answers <em className="font-normal italic text-[#24473B]">(Band 8.5–9.0).</em>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#5C6660]">
          Study curated high-band sample responses with annotated collocations, cohesive devices,
          grammar commentary, and Bengali summaries. Note: these are illustrative target models, not official Cambridge scores.
        </p>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`shrink-0 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
              category === cat
                ? 'border-[#24473B] bg-[#24473B] text-white'
                : 'border-[#E8E4DC] bg-white text-[#5C6660] hover:border-[#24473B]/40 hover:text-[#1E2421]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E4DC] bg-white p-10 text-center text-sm text-[#5C6660]">
          No model answers published in this category yet. Admins can add more from the Admin Console.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-2.5">
            {filtered.map((item) => {
              const isSelected = active?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-[#24473B] bg-[#24473B] text-white'
                      : 'border-[#E8E4DC] bg-white text-[#1E2421] hover:border-[#24473B]/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
                    <span className={isSelected ? 'text-[#CBE0D6]' : 'text-[#5C6660]'}>
                      {item.category}
                    </span>
                    <span className="font-mono">{item.cefr}</span>
                  </div>
                  <div className="mt-1 font-serif text-base font-semibold leading-snug">
                    {item.title}
                  </div>
                  <div className={`mt-1 font-mono text-[11px] ${isSelected ? 'text-white/80' : 'text-[#24473B]'}`}>
                    {item.bandTarget}
                  </div>
                </button>
              );
            })}
          </div>

          {active && (
            <article className="space-y-6 rounded-2xl border border-[#E8E4DC] bg-white p-6 lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8E4DC] pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#24473B]">
                    <BookOpen className="h-3.5 w-3.5" />
                    {active.category} · {active.bandTarget}
                  </div>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1E2421]">
                    {active.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => speak(active.response)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E4DC] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#1E2421] transition hover:border-[#24473B]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#24473B]" />
                  Listen
                </button>
              </div>

              <div className="rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6660]">
                  Prompt
                </div>
                <p className="mt-1 text-sm font-medium text-[#1E2421]">{active.prompt}</p>
              </div>

              <div className="space-y-4 text-[15px] leading-relaxed text-[#1E2421]">
                {active.response.split(/\n\n+/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {state.languageHint === 'en-bn' && (
                <div className="rounded-xl border border-[#DCE5DF] bg-[#F1F5F2] p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#24473B]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Examiner Takeaway (বাংলা)
                  </div>
                  <p className="mt-1.5 font-bangla text-sm leading-relaxed text-[#1E2421]">
                    {active.summaryBangla}
                  </p>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6660]">
                    Key Collocations
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#1E2421]">
                    {active.collocations.map((c, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#24473B]" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6660]">
                    Cohesive Devices
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#1E2421]">
                    {active.cohesiveDevices.map((c, i) => (
                      <li key={i} className="font-mono text-xs text-[#24473B]">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-[#E8E4DC] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6660]">
                  Vocabulary Highlights
                </h3>
                <div className="mt-3 divide-y divide-[#EFECE6]">
                  {active.vocabHighlights.map((v, i) => (
                    <div key={i} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
                      <span className="font-semibold text-[#1E2421]">{v.word}</span>
                      <span className="font-bangla text-xs text-[#24473B]">{v.bangla}</span>
                      <span className="w-full text-xs text-[#5C6660]">{v.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#E8E4DC] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6660]">
                  Grammar Notes
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-sm text-[#1E2421]">
                  {active.grammarNotes.map((g, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#24473B]" />
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
