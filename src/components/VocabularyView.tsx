import { useMemo, useState } from 'react';
import { Bookmark, Check, Network, RotateCw, Search, Trash2, Volume2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { VOCAB_ITEMS } from '../data/content';
import { CEFR_ORDER } from '../data/englishEcosystem';
import { VISUAL_VOCAB_BANK } from '../data/visualVocabBank';
import { VisualWordMap } from './VisualWordMap';
import type { CefrLevel, SkillKey } from '../types/ielts';

const MODULES: Array<{ key: SkillKey; label: string; note: string }> = [
  { key: 'reading', label: 'Reading', note: 'High-frequency passage words' },
  { key: 'listening', label: 'Listening', note: 'Common answer & spelling words' },
  { key: 'writing', label: 'Writing', note: 'Formal academic replacements' },
  { key: 'speaking', label: 'Speaking', note: 'Natural Part 2 & 3 expressions' },
];

type VocabTab = 'map' | 'flashcards' | 'quiz' | 'list' | 'saved' | 'spelling';

export function VocabularyView() {
  const {
    state,
    savedWords,
    saveDictionaryWord,
    deleteDictionaryWord,
    toggleSavedVocab,
    bookmarks,
    removeBookmarkItem,
  } = useStore();

  const [subMode, setSubMode] = useState<VocabTab>('map');
  const [cefrFilter, setCefrFilter] = useState<'All' | CefrLevel>('All');
  const [search, setSearch] = useState('');
  const [selectedWordId, setSelectedWordId] = useState(VISUAL_VOCAB_BANK[0].id);
  const [moduleTab, setModuleTab] = useState<'all' | SkillKey>('all');
  const [expandedId, setExpandedId] = useState<string | null>(VOCAB_ITEMS[0].id);

  // Flashcard / Spaced Repetition state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mastery, setMastery] = useState<Record<string, 'again' | 'hard' | 'good' | 'easy'>>({});

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPick, setQuizPick] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState({ right: 0, total: 0 });

  // Spelling state
  const [spellingIdx, setSpellingIdx] = useState(0);
  const [spellingInput, setSpellingInput] = useState('');
  const [spellingChecked, setSpellingChecked] = useState<boolean | null>(null);

  const filteredVisual = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VISUAL_VOCAB_BANK.filter((w) => {
      if (cefrFilter !== 'All' && w.cefr !== cefrFilter) return false;
      if (
        q &&
        !w.word.toLowerCase().includes(q) &&
        !w.bangla.toLowerCase().includes(q) &&
        !w.definition.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cefrFilter, search]);

  const activeWord =
    VISUAL_VOCAB_BANK.find((w) => w.id === selectedWordId) || VISUAL_VOCAB_BANK[0];
  const activeCard =
    filteredVisual[cardIdx % Math.max(1, filteredVisual.length)] || VISUAL_VOCAB_BANK[0];

  const quizTarget = VISUAL_VOCAB_BANK[quizIdx % VISUAL_VOCAB_BANK.length];
  const quizOptions = useMemo(() => {
    const pool = VISUAL_VOCAB_BANK.filter((w) => w.id !== quizTarget.id);
    const distractors = pool
      .slice((quizIdx * 3) % (pool.length - 3), ((quizIdx * 3) % (pool.length - 3)) + 3)
      .map((d) => d.bangla);
    const all = [quizTarget.bangla, ...distractors];
    // Deterministic shuffle
    return all.sort((a, b) => ((a.length + quizIdx * 7) % 5) - ((b.length + quizIdx * 7) % 5));
  }, [quizTarget, quizIdx]);

  const masteredCount = Object.values(mastery).filter((v) => v === 'good' || v === 'easy').length;
  const visibleList = VOCAB_ITEMS.filter((v) => moduleTab === 'all' || v.module === moduleTab);
  const currentSpellWord = VOCAB_ITEMS.filter((v) => v.module === 'listening')[spellingIdx % 3];

  const speakWord = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    }
  };

  const handleSaveVisual = async (entry: typeof activeWord) => {
    await saveDictionaryWord({
      word: entry.word,
      bangla: entry.bangla,
      definition: entry.definition,
      pos: `${entry.pos} · ${entry.cefr}`,
      ipa: entry.ipa,
      example: entry.example,
      exampleBangla: entry.exampleBangla,
      synonyms: entry.synonyms,
      antonyms: entry.antonyms,
      collocations: entry.collocations,
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320]">
            Visual <span className="italic font-normal text-[#24473B]">Vocabulary.</span>
          </h1>
          <p className="text-sm text-[#525854] mt-1.5 tabular-nums">
            Interactive word maps, word-family trees, 3D spaced-repetition flashcards &amp; quizzes ·{' '}
            {VISUAL_VOCAB_BANK.length} visual words · {savedWords.length} saved to cloud
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-xl self-start">
          {[
            { id: 'map', label: 'Word Map' },
            { id: 'flashcards', label: 'Flashcards' },
            { id: 'quiz', label: 'Quiz' },
            { id: 'list', label: 'Cambridge List' },
            { id: 'saved', label: `Saved (${savedWords.length})` },
            { id: 'spelling', label: 'Spelling' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubMode(t.id as VocabTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                subMode === t.id
                  ? 'bg-white text-[#1E2320] shadow-xs'
                  : 'text-[#616763] hover:text-[#1E2320]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mastery Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-[#616763]">Visual Words</p>
          <p className="font-mono text-2xl font-semibold text-[#1E2320] mt-1 tabular-nums">
            {VISUAL_VOCAB_BANK.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-[#616763]">Cards Mastered</p>
          <p className="font-mono text-2xl font-semibold text-[#24473B] mt-1 tabular-nums">
            {masteredCount} / {VISUAL_VOCAB_BANK.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-[#616763]">Quiz Accuracy</p>
          <p className="font-mono text-2xl font-semibold text-[#1E2320] mt-1 tabular-nums">
            {quizScore.total > 0 ? `${Math.round((quizScore.right / quizScore.total) * 100)}%` : '—'}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-[#616763]">Cloud Saved</p>
          <p className="font-mono text-2xl font-semibold text-[#24473B] mt-1 tabular-nums">
            {savedWords.length}
          </p>
        </div>
      </div>

      {/* TAB 1: INTERACTIVE WORD MAP & FAMILY TREE */}
      {subMode === 'map' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7C827D] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search word or বাংলা অর্থ…"
                className="w-full glass-input rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none"
              />
            </div>

            <div className="flex gap-1 overflow-x-auto pb-1">
              {(['All', ...CEFR_ORDER] as const).map((lv) => (
                <button
                  key={lv}
                  onClick={() => setCefrFilter(lv)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded-lg whitespace-nowrap shrink-0 cursor-pointer border transition ${
                    cefrFilter === lv
                      ? 'bg-[#24473B] text-white border-[#24473B]'
                      : 'glass-control text-[#5C6660] border-transparent'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>

            <div className="glass-panel rounded-2xl max-h-[540px] overflow-y-auto divide-y divide-[#EFECE5]">
              {filteredVisual.map((w) => {
                const isSel = w.id === activeWord.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => setSelectedWordId(w.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isSel ? 'bg-[#EDF4F0]' : 'hover:bg-[#FAF9F6]/60'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-editorial text-lg font-semibold text-[#1E2320]">
                        {w.word}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#24473B]">
                        {w.cefr}
                      </span>
                    </div>
                    <p className="font-bangla text-xs text-[#525854] truncate mt-0.5">
                      {w.bangla}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="lg:col-span-8 space-y-5">
            {/* Word Hero Summary Card */}
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#24473B]">
                    {activeWord.cefr} · {activeWord.pos} · {activeWord.ieltsTag}
                  </p>
                  <h2 className="font-editorial text-4xl text-[#1E2320] mt-1">
                    {activeWord.word}
                  </h2>
                  <p className="font-mono text-sm text-[#616763] mt-0.5">{activeWord.ipa}</p>
                  <p className="font-bangla text-lg font-medium text-[#24473B] mt-2">
                    {activeWord.bangla}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => speakWord(activeWord.word)}
                    className="inline-flex items-center gap-1.5 rounded-xl glass-control px-3.5 py-2 text-xs font-medium text-[#1E2320] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-[#24473B]" />
                    Listen
                  </button>
                  <button
                    onClick={() => handleSaveVisual(activeWord)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#24473B] text-white px-4 py-2 text-xs font-medium hover:bg-[#1B372E] cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    Save Word
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#3F4541] leading-relaxed">{activeWord.definition}</p>

              <div className="rounded-xl bg-[#FAF8F3] border border-[#E8E4DC] p-4 space-y-1">
                <p className="text-sm italic text-[#1E2320]">“{activeWord.example}”</p>
                {state.languageHint === 'en-bn' && (
                  <p className="font-bangla text-xs text-[#24473B]">{activeWord.exampleBangla}</p>
                )}
              </div>
            </div>

            {/* Interactive SVG Mind Map */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#525854]">
                <Network className="w-4 h-4 text-[#24473B]" />
                Interactive Relationship Mind Map
              </div>
              <VisualWordMap entry={activeWord} onSpeak={speakWord} />
            </div>

            {/* Word Family & Phrasal Expressions Grid */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#616763]">
                  Word Family Tree
                </h3>
                <div className="space-y-2 text-sm">
                  {Object.entries(activeWord.wordFamily).map(([form, val]) =>
                    val ? (
                      <div key={form} className="flex items-center justify-between border-b border-[#EFECE5] pb-1.5">
                        <span className="capitalize text-xs text-[#616763]">{form}</span>
                        <button
                          onClick={() => speakWord(val)}
                          className="font-mono text-sm font-semibold text-[#1E2320] hover:text-[#24473B] cursor-pointer"
                        >
                          {val}
                        </button>
                      </div>
                    ) : null
                  )}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#616763]">
                  Collocations &amp; Expressions
                </h3>
                <ul className="space-y-1.5 text-sm text-[#1E2320]">
                  {activeWord.collocations.map((c) => (
                    <li key={c}>· {c}</li>
                  ))}
                  {activeWord.phrasalExpressions.map((p) => (
                    <li key={p} className="text-[#24473B] italic">
                      · {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 3D SPACED-REPETITION FLASHCARDS */}
      {subMode === 'flashcards' && (
        <div className="max-w-xl mx-auto space-y-6">
          <div className="flex items-center justify-between text-xs text-[#616763] tabular-nums">
            <span>
              Card {(cardIdx % Math.max(1, filteredVisual.length)) + 1} of {filteredVisual.length}
            </span>
            <span>Mastered: {masteredCount}</span>
          </div>

          <div
            className="perspective-1000 h-[320px] cursor-pointer"
            onClick={() => setFlipped((f) => !f)}
          >
            <div className={`relative w-full h-full preserve-3d ${flipped ? 'rotate-y-180' : ''}`}>
              {/* Front */}
              <div className="absolute inset-0 backface-hidden glass-panel rounded-3xl p-8 flex flex-col items-center justify-center text-center gap-3">
                <p className="text-xs font-mono text-[#24473B]">
                  {activeCard.cefr} · {activeCard.pos}
                </p>
                <h2 className="font-editorial text-5xl text-[#1E2320]">{activeCard.word}</h2>
                <p className="font-mono text-sm text-[#616763]">{activeCard.ipa}</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakWord(activeCard.word);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl glass-control px-4 py-2 text-xs font-medium text-[#1E2320] cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-[#24473B]" /> Listen
                </button>
                <p className="text-xs text-[#7C827D] mt-4 inline-flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5" /> Tap card to reveal Bengali meaning &amp; collocations
                </p>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 glass-panel rounded-3xl p-8 flex flex-col justify-between text-center">
                <div className="space-y-2">
                  <p className="font-bangla text-2xl font-semibold text-[#24473B]">
                    {activeCard.bangla}
                  </p>
                  <p className="text-sm text-[#3F4541]">{activeCard.definition}</p>
                </div>
                <div className="rounded-xl bg-[#FAF8F3] border border-[#E8E4DC] p-3.5 text-xs space-y-1">
                  <p className="italic text-[#1E2320]">“{activeCard.example}”</p>
                  <p className="font-bangla text-[#24473B]">{activeCard.exampleBangla}</p>
                </div>
                <p className="text-xs text-[#616763]">
                  Synonyms: <span className="font-medium text-[#1E2320]">{activeCard.synonyms.map((s) => s.word).join(', ')}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {([
              { key: 'again', label: 'Again', sub: 'Repeat soon' },
              { key: 'hard', label: 'Hard', sub: '1 day' },
              { key: 'good', label: 'Good', sub: '3 days' },
              { key: 'easy', label: 'Easy', sub: '7 days' },
            ] as const).map((rating) => (
              <button
                key={rating.key}
                onClick={() => {
                  setMastery((prev) => ({ ...prev, [activeCard.id]: rating.key }));
                  setFlipped(false);
                  setCardIdx((i) => i + 1);
                }}
                className="glass-panel glass-interactive rounded-xl py-3 px-2 text-center cursor-pointer"
              >
                <div className="text-xs font-semibold text-[#1E2320]">{rating.label}</div>
                <div className="text-[10.5px] text-[#616763] mt-0.5">{rating.sub}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: VOCABULARY QUIZ */}
      {subMode === 'quiz' && (
        <div className="max-w-xl mx-auto glass-panel rounded-3xl p-8 space-y-6">
          <div className="flex items-center justify-between text-xs text-[#616763] tabular-nums">
            <span>Question {quizIdx + 1}</span>
            <span>
              Score: {quizScore.right} / {quizScore.total}
            </span>
          </div>

          <div className="text-center space-y-2">
            <p className="text-xs font-mono text-[#24473B]">
              {quizTarget.cefr} · {quizTarget.pos}
            </p>
            <h2 className="font-editorial text-4xl text-[#1E2320]">{quizTarget.word}</h2>
            <button
              onClick={() => speakWord(quizTarget.word)}
              className="inline-flex items-center gap-1.5 text-xs text-[#24473B] hover:underline cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> Play pronunciation
            </button>
          </div>

          <div className="space-y-2.5">
            {quizOptions.map((opt) => {
              const picked = quizPick === opt;
              const isRight = opt === quizTarget.bangla;
              let cls = 'glass-control text-[#1E2320]';
              if (quizPick) {
                if (isRight) cls = 'bg-[#EDF4F0] border-[#24473B] text-[#1D3B31]';
                else if (picked) cls = 'bg-[#FDF3F2] border-[#C96B5E] text-[#8E2A2A]';
              }
              return (
                <button
                  key={opt}
                  disabled={Boolean(quizPick)}
                  onClick={() => {
                    setQuizPick(opt);
                    setQuizScore((s) => ({
                      right: s.right + (opt === quizTarget.bangla ? 1 : 0),
                      total: s.total + 1,
                    }));
                  }}
                  className={`w-full text-left px-4 py-3 rounded-xl border font-bangla text-sm transition cursor-pointer ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {quizPick && (
            <div className="flex items-center justify-between pt-3 border-t border-[#EFECE5]">
              <span className="text-xs text-[#525854] italic">“{quizTarget.example}”</span>
              <button
                onClick={() => {
                  setQuizIdx((i) => i + 1);
                  setQuizPick(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#24473B] text-white text-xs font-medium cursor-pointer shrink-0 ml-3"
              >
                Next word →
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CAMBRIDGE LIST (preserved) */}
      {subMode === 'list' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MODULES.map((m) => (
              <button
                key={m.key}
                onClick={() => setModuleTab(moduleTab === m.key ? 'all' : m.key)}
                className={`text-left glass-panel glass-interactive rounded-2xl p-5 cursor-pointer ${
                  moduleTab === m.key ? 'ring-2 ring-[#24473B]' : ''
                }`}
              >
                <div className="font-editorial text-2xl text-[#1E2320]">{m.label}</div>
                <p className="text-xs text-[#525854] mt-1">{m.note}</p>
              </button>
            ))}
          </div>

          <div className="glass-panel rounded-2xl divide-y divide-[#EFECE5]">
            {visibleList.map((item) => {
              const expanded = expandedId === item.id;
              const saved = state.savedVocabIds.includes(item.id);
              return (
                <div key={item.id} className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <button
                      onClick={() => setExpandedId(expanded ? null : item.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-editorial text-2xl text-[#1E2320]">{item.word}</span>
                        <span className="text-xs italic text-[#7C827D]">{item.pos}</span>
                        <span className="font-bangla text-sm text-[#24473B]">{item.bangla}</span>
                      </div>
                      <p className="text-xs text-[#616763] mt-1 tabular-nums capitalize">
                        {item.module} · Reference hits: {item.cambridgeCount}
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => speakWord(item.word)}
                        className="p-2 rounded-lg hover:bg-[#F4F1EA] text-[#525854] cursor-pointer"
                        aria-label={`Pronounce ${item.word}`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => toggleSavedVocab(item.id)}
                        className={`p-2 rounded-lg cursor-pointer ${
                          saved ? 'text-[#24473B] bg-[#EDF4F0]' : 'text-[#7C827D] hover:bg-[#F4F1EA]'
                        }`}
                        aria-label={saved ? 'Remove from saved' : 'Save word'}
                      >
                        {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-4 pt-4 border-t border-[#EFECE5] grid md:grid-cols-12 gap-5 text-sm">
                      <div className="md:col-span-7 space-y-2">
                        <p className="text-[#2F3531]">{item.definition}</p>
                        <p className="italic text-[#1E2320] bg-[#FAF8F3] px-3.5 py-2.5 rounded-lg">
                          “{item.example}”
                        </p>
                        <p className="text-xs text-[#616763]">
                          Synonym: <span className="text-[#1E2320] font-medium">{item.synonym}</span>
                        </p>
                      </div>
                      <div className="md:col-span-5 bg-[#FAF8F3] rounded-xl p-4 space-y-2 text-xs">
                        <p className="font-semibold text-[#1E2320]">Usage breakdown</p>
                        <div className="space-y-1 text-[#525854] tabular-nums">
                          <div className="flex justify-between">
                            <span>Listening transcripts</span>
                            <span className="font-mono text-[#1E2320]">{item.transcriptHits}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Reading passages</span>
                            <span className="font-mono text-[#1E2320]">{item.readingHits}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Direct answer keys</span>
                            <span className="font-mono text-[#1E2320]">{item.answerHits}</span>
                          </div>
                        </div>
                        <p className="pt-2 border-t border-[#E8E4DC] text-[#525854]">
                          {item.contextNote}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: SAVED WORDS (preserved) */}
      {subMode === 'saved' && (
        <div className="space-y-6">
          {savedWords.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
              <p className="font-editorial text-2xl text-[#1E2320]">No saved dictionary words yet</p>
              <p className="text-sm text-[#616763] font-bangla">
                Word Map অথবা Roadmap Library থেকে যেকোনো শব্দে ক্লিক করে “Save Word” চাপলে এখানে স্থায়ীভাবে সংরক্ষিত হবে।
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {savedWords.map((w) => (
                <div key={w.id} className="glass-panel rounded-2xl p-6 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="font-editorial text-2xl text-[#1E2320]">{w.word}</h3>
                        <span className="text-xs italic text-[#7C827D]">{w.pos}</span>
                        {w.ipa && <span className="text-xs font-mono text-[#7C827D]">{w.ipa}</span>}
                      </div>
                      <p className="font-bangla text-base font-medium text-[#24473B] mt-0.5">
                        {w.bangla}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => speakWord(w.word)}
                        className="p-2 rounded-lg hover:bg-[#F4F1EA] text-[#525854] cursor-pointer"
                        aria-label={`Pronounce ${w.word}`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteDictionaryWord(w.id)}
                        className="p-2 rounded-lg hover:bg-[#FDF2F2] text-[#888E89] hover:text-[#A63A3A] cursor-pointer"
                        aria-label={`Delete ${w.word}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#2F3531] leading-relaxed">{w.definition}</p>
                  {w.example && (
                    <div className="p-3 rounded-lg bg-[#FAF8F3] space-y-1 text-xs">
                      <p className="italic text-[#1E2320]">“{w.example}”</p>
                      {w.exampleBangla && (
                        <p className="font-bangla text-[#24473B]">{w.exampleBangla}</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {bookmarks.filter((b) => b.kind === 'word').length > 0 && (
            <div className="glass-panel rounded-2xl p-6 space-y-3">
              <h2 className="font-editorial text-xl text-[#1E2320]">Bookmarked Words</h2>
              <div className="divide-y divide-[#F1EEE7]">
                {bookmarks
                  .filter((b) => b.kind === 'word')
                  .map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-sm font-medium text-[#1E2320]">{b.title}</span>
                        <span className="ml-2 text-xs font-bangla text-[#24473B]">{b.subtitle}</span>
                      </div>
                      <button
                        onClick={() => removeBookmarkItem(b.id)}
                        className="text-xs text-[#888E89] hover:text-[#A63A3A] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SPELLING DRILL */}
      {subMode === 'spelling' && (
        <div className="glass-panel rounded-3xl p-8 max-w-xl mx-auto text-center space-y-5">
          <p className="text-xs text-[#616763]">Listening Spelling Drill</p>
          <h2 className="font-editorial text-3xl text-[#1E2320]">Listen &amp; type the exact word</h2>
          <p className="font-bangla text-sm text-[#24473B]">অর্থ: {currentSpellWord.bangla}</p>
          <button
            onClick={() => speakWord(currentSpellWord.word)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            Play pronunciation
          </button>

          <div className="pt-2">
            <input
              type="text"
              value={spellingInput}
              onChange={(e) => {
                setSpellingInput(e.target.value);
                setSpellingChecked(null);
              }}
              placeholder="Type spelling here…"
              className="w-full max-w-xs glass-input px-4 py-2.5 text-center rounded-xl text-sm outline-none"
            />
          </div>

          {spellingChecked !== null && (
            <p
              className={`text-sm font-medium ${
                spellingChecked ? 'text-[#3B6D59]' : 'text-[#A63A3A]'
              }`}
            >
              {spellingChecked
                ? `Correct! "${currentSpellWord.word}"`
                : `Not quite — correct spelling is "${currentSpellWord.word}".`}
            </p>
          )}

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() =>
                setSpellingChecked(
                  spellingInput.trim().toLowerCase() === currentSpellWord.word.toLowerCase()
                )
              }
              className="px-4 py-2 rounded-xl border border-[#24473B] text-[#24473B] text-xs font-medium cursor-pointer"
            >
              Check spelling
            </button>
            <button
              onClick={() => {
                setSpellingIdx((i) => i + 1);
                setSpellingInput('');
                setSpellingChecked(null);
              }}
              className="px-4 py-2 rounded-xl glass-control text-[#1E2320] text-xs font-medium cursor-pointer"
            >
              Next word
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
