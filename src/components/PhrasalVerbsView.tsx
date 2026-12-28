import { useMemo, useState } from 'react';
import { Bookmark, Check, Search, Volume2 } from 'lucide-react';
import { CEFR_ORDER, PHRASAL_VERBS } from '../data/englishEcosystem';
import { useStore } from '../context/StoreContext';
import type { CefrLevel } from '../types/ielts';

const CATEGORIES = ['All', 'Academic', 'Daily', 'Work', 'IELTS Speaking'] as const;

export function PhrasalVerbsView() {
  const { state, saveDictionaryWord } = useStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [cefr, setCefr] = useState<'All' | CefrLevel>('All');
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PHRASAL_VERBS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (cefr !== 'All' && item.cefr !== cefr) return false;
      if (
        q &&
        !item.verb.toLowerCase().includes(q) &&
        !item.meaning.toLowerCase().includes(q) &&
        !item.bangla.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [search, category, cefr]);

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  const handleSave = async (item: (typeof PHRASAL_VERBS)[number]) => {
    await saveDictionaryWord({
      word: item.verb,
      bangla: item.bangla,
      definition: item.meaning,
      pos: `phrasal verb (${item.category})`,
      ipa: item.cefr,
      example: item.example,
      exampleBangla: item.exampleBangla,
      synonyms: [{ word: item.formalAlternative, bangla: 'আনুষ্ঠানিক বিকল্প' }],
      antonyms: [],
      collocations: [item.verb],
    });
    setSavedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="border-b border-[#E8E4DC] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6660]">
          Lexical Mastery
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#1E2421]">
          Phrasal Verbs <em className="font-normal italic text-[#24473B]">&amp; Usage.</em>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#5C6660]">
          Master high-utility phrasal verbs organised by CEFR level and context—with Bengali meanings,
          playable audio, and formal academic equivalents for Writing Task 2.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A847E]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search verb, meaning, or বাংলা অর্থ…"
            className="w-full rounded-xl border border-[#E8E4DC] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1E2421] outline-none focus:border-[#24473B]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
          className="rounded-xl border border-[#E8E4DC] bg-white px-3.5 py-2.5 text-sm text-[#1E2421] outline-none focus:border-[#24473B]"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={cefr}
          onChange={(e) => setCefr(e.target.value as 'All' | CefrLevel)}
          className="rounded-xl border border-[#E8E4DC] bg-white px-3.5 py-2.5 text-sm text-[#1E2421] outline-none focus:border-[#24473B]"
        >
          <option value="All">All CEFR Levels</option>
          {CEFR_ORDER.map((lv) => (
            <option key={lv} value={lv}>
              {lv}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => {
          const isSaved = savedIds.includes(item.id);
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E8E4DC] bg-white p-5 transition hover:border-[#24473B]/40"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <h2 className="font-serif text-2xl font-semibold text-[#1E2421]">
                        {item.verb}
                      </h2>
                      <span className="font-mono text-xs font-semibold text-[#24473B]">
                        {item.cefr}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#5C6660]">{item.category}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speak(`${item.verb}. ${item.example}`)}
                      className="rounded-lg border border-[#E8E4DC] p-2 text-[#24473B] transition hover:bg-[#F1F5F2]"
                      title="Listen"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave(item)}
                      className={`rounded-lg border p-2 transition ${
                        isSaved
                          ? 'border-[#24473B] bg-[#24473B] text-white'
                          : 'border-[#E8E4DC] text-[#5C6660] hover:border-[#24473B] hover:text-[#24473B]'
                      }`}
                      title="Save to My Vocabulary"
                    >
                      {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm font-medium text-[#1E2421]">{item.meaning}</p>
                {state.languageHint === 'en-bn' && (
                  <p className="mt-1 font-bangla text-sm font-medium text-[#24473B]">{item.bangla}</p>
                )}

                <div className="mt-4 rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-3.5">
                  <p className="text-sm italic text-[#1E2421]">“{item.example}”</p>
                  {state.languageHint === 'en-bn' && (
                    <p className="mt-1 font-bangla text-xs text-[#5C6660]">{item.exampleBangla}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EFECE6] pt-3 text-xs">
                <span className="text-[#5C6660]">Formal Writing Alternative</span>
                <span className="font-mono font-semibold text-[#1E2421]">
                  {item.formalAlternative}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-[#E8E4DC] bg-white p-10 text-center text-sm text-[#5C6660]">
          No phrasal verbs match your current filter. Try clearing the search or level filter.
        </div>
      )}
    </div>
  );
}
