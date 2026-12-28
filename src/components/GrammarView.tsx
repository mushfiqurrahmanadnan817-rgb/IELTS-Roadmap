import { useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Search, Sparkles, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { GRAMMAR_TOPICS } from '../data/content';
import { FULL_GRAMMAR_BANK, type RichGrammarTopic } from '../data/grammarBank';
import { CEFR_ORDER } from '../data/englishEcosystem';
import { generatePracticeSetApi } from '../services/ai';
import type { CefrLevel } from '../types/ielts';

function isTrackB(cefr?: CefrLevel) {
  return cefr === 'B2+' || cefr === 'C1' || cefr === 'C2';
}

type ExtendedGrammarQuizItem = RichGrammarTopic['quiz'][number] & {
  distractorNoteBangla?: string;
  grammarRuleBangla?: string;
  exampleEn?: string;
  exampleBn?: string;
};

type ExtendedGrammarTopic = Omit<RichGrammarTopic, 'quiz'> & {
  quiz: ExtendedGrammarQuizItem[];
  isAi?: boolean;
};

const CATEGORIES = [
  'All',
  'Basic Grammar',
  'Tenses',
  'Sentences & Connectors',
  'Modals & Word Forms',
  'IELTS Writing Grammar',
] as const;

export function GrammarView() {
  const { state, activeTrack, setActiveTrack, markGrammarDone, logPracticeSession, addMistakes } = useStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [cefr, setCefr] = useState<'All' | CefrLevel>('All');
  const [trackOnly, setTrackOnly] = useState<boolean>(false);
  const [generatedTopics, setGeneratedTopics] = useState<ExtendedGrammarTopic[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const allTopics: ExtendedGrammarTopic[] = useMemo(() => {
    const legacy: ExtendedGrammarTopic[] = GRAMMAR_TOPICS.map((g) => ({
      ...g,
      cefr: g.category === 'IELTS Writing Grammar' ? 'B2+' : g.category === 'Tenses' ? 'B1' : 'B2',
      quiz: g.quiz.map((q) => ({
        ...q,
        explanationBangla: g.rules[0]?.bangla || q.explanation,
      })),
    }));
    const map = new Map<string, ExtendedGrammarTopic>();
    [...generatedTopics, ...FULL_GRAMMAR_BANK, ...legacy].forEach((t) => map.set(t.id, t));
    return Array.from(map.values());
  }, [generatedTopics]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTopics.filter((t) => {
      if (trackOnly) {
        if (activeTrack === 'track-b' && !isTrackB(t.cefr)) return false;
        if (activeTrack === 'track-a' && isTrackB(t.cefr)) return false;
      }
      if (category !== 'All' && t.category !== category) return false;
      if (cefr !== 'All' && t.cefr !== cefr) return false;
      if (
        q &&
        !`${t.title} ${t.titleBangla} ${t.summary} ${t.category}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allTopics, trackOnly, activeTrack, category, cefr, search]);

  const [selectedId, setSelectedId] = useState(FULL_GRAMMAR_BANK[0].id);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const handleGenerateFresh = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const targetCefr: CefrLevel =
        cefr !== 'All' ? cefr : activeTrack === 'track-b' ? 'C1' : 'B2';
      const res = await generatePracticeSetApi({
        module: 'grammar',
        track: activeTrack,
        cefr: targetCefr,
        topic: category !== 'All' ? category : undefined,
        questionCount: 4,
      });
      const fresh: ExtendedGrammarTopic = {
        id: res.id,
        title: res.title,
        titleBangla: `${res.topic} · AI জেনারেটেড ড্রিল`,
        category:
          category !== 'All'
            ? (category as RichGrammarTopic['category'])
            : activeTrack === 'track-b'
            ? 'IELTS Writing Grammar'
            : 'Sentences & Connectors',
        cefr: res.cefr,
        durationLabel: `${res.durationMin || 6} min`,
        summary: res.grammarNote || `Focused ${res.cefr} grammar practice calibrated for ${activeTrack === 'track-b' ? 'Band 8.0–9.0' : 'Band 6.0–7.5'}.`,
        isAi: true,
        rules: (res.vocabNotes || []).slice(0, 3).map((v) => ({
          rule: v.word,
          example: v.meaning,
          bangla: v.bangla,
        })),
        quiz: res.questions.map((q) => ({
          question: q.prompt,
          options: q.options && q.options.length > 0 ? q.options : [q.answer],
          answer: q.answer,
          explanation: q.explanation,
          explanationBangla: q.explanationBangla,
          distractorNoteBangla: q.distractorNoteBangla,
          grammarRuleBangla: q.grammarRuleBangla,
          exampleEn: q.exampleEn,
          exampleBn: q.exampleBn,
        })),
      };
      if (fresh.rules.length === 0) {
        fresh.rules = [
          {
            rule: `${res.cefr} Target Structure`,
            example: res.grammarNote || 'Focus on accuracy, nuance, and cohesive flow.',
            bangla: activeTrack === 'track-b' ? 'উচ্চমানের একাডেমিক ও সূক্ষ্ম ব্যাকরণ অনুশীলন।' : 'দৈনন্দিন ও IELTS ব্যাকরণের নির্ভুল ব্যবহার।',
          },
        ];
      }
      setGeneratedTopics((prev) => [fresh, ...prev]);
      setSelectedId(fresh.id);
      setTrackOnly(false);
      setCefr('All');
      setCategory('All');
      setQuizAnswers({});
      setQuizSubmitted(false);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate grammar drill.');
    } finally {
      setGenerating(false);
    }
  };

  const topic =
    filtered.find((g) => g.id === selectedId) ||
    filtered[0] ||
    allTopics[0];

  const totalQuestions = allTopics.reduce((acc, t) => acc + t.quiz.length, 0);

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    markGrammarDone(topic.id);
    const correctCount = topic.quiz.filter((q, idx) => (quizAnswers[idx] || '') === q.answer).length;
    logPracticeSession({
      module: 'grammar',
      track: topic.cefr === 'B2+' || topic.cefr === 'C1' || topic.cefr === 'C2' ? 'track-b' : activeTrack,
      cefr: topic.cefr,
      totalQuestions: topic.quiz.length,
      correctCount,
      durationSec: 90,
      scorePct: Math.round((correctCount / Math.max(1, topic.quiz.length)) * 100),
    });
    const wrong = topic.quiz
      .map((q, idx) => ({ q, chosen: quizAnswers[idx] || '' }))
      .filter(({ q, chosen }) => chosen !== q.answer)
      .map(({ q, chosen }) => ({
        module: 'grammar' as const,
        source: `Grammar · ${topic.title}`,
        original: chosen ? `Answered "${chosen}"` : 'Left blank',
        corrected: q.answer,
        type: topic.category,
        explanation: q.explanation,
        explanationBangla: q.explanationBangla,
      }));
    if (wrong.length > 0) addMistakes(wrong);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320] dark:text-slate-100">
            Grammar <span className="italic font-normal text-[#24473B] dark:text-emerald-400">Practice.</span>
          </h1>
          <p className="text-sm text-[#525854] dark:text-slate-300 mt-1.5">
            {allTopics.length} structured lessons · {totalQuestions} unique quiz questions across CEFR A2–C1 with Bangla explanations and unlimited AI drills.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="text-xs font-mono tabular-nums text-[#616763] dark:text-slate-400">
            Completed {state.completedGrammarIds.length} / {allTopics.length}
          </span>
          <button
            type="button"
            onClick={handleGenerateFresh}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {generating ? 'Generating…' : 'Generate Fresh Drill (AI)'}
          </button>
        </div>
      </div>

      {genError && (
        <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-rose-950/50 border border-[#F2CCCC] text-xs text-[#9B2C2C] dark:text-rose-200">
          {genError}
        </div>
      )}

      {/* Track Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 p-1 glass-control rounded-xl">
          <button
            type="button"
            onClick={() => {
              setActiveTrack('track-a');
              setTrackOnly(true);
            }}
            className={`px-3 py-1.5 text-xs font-mono rounded-lg cursor-pointer ${
              trackOnly && activeTrack === 'track-a'
                ? 'bg-[#24473B] text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                : 'text-[#616763] dark:text-slate-300'
            }`}
          >
            Track A · 6.0–7.5
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTrack('track-b');
              setTrackOnly(true);
            }}
            className={`px-3 py-1.5 text-xs font-mono rounded-lg cursor-pointer ${
              trackOnly && activeTrack === 'track-b'
                ? 'bg-[#7A5119] text-white dark:bg-amber-400 dark:text-slate-950 font-semibold'
                : 'text-[#616763] dark:text-slate-300'
            }`}
          >
            Track B · 8.0–9.0
          </button>
          <button
            type="button"
            onClick={() => setTrackOnly(false)}
            className={`px-3 py-1.5 text-xs font-mono rounded-lg cursor-pointer ${
              !trackOnly
                ? 'bg-black/10 dark:bg-white/15 text-[#1E2320] dark:text-slate-100 font-semibold'
                : 'text-[#616763] dark:text-slate-300'
            }`}
          >
            All Tracks
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#7C827D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search grammar topics (e.g. Inversion, Conditionals, Articles)…"
            className="glass-input w-full pl-9 pr-3 py-2 rounded-xl text-sm"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="glass-input px-3 py-2 rounded-xl text-xs"
          aria-label="Filter by grammar category"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All categories' : c}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 p-1 glass-control rounded-xl overflow-x-auto max-w-full">
          {(['All', ...CEFR_ORDER] as const).map((lv) => (
            <button
              key={lv}
              onClick={() => setCefr(lv)}
              className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cefr === lv
                  ? 'bg-[#24473B] text-white dark:bg-emerald-500/90 dark:text-slate-950'
                  : 'text-[#616763] dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {lv === 'All' ? 'All' : lv}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 glass-panel rounded-2xl divide-y divide-[var(--glass-border-subtle)] max-h-[680px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-5 text-xs text-[#616763] dark:text-slate-400">
              No lessons match that filter.
            </p>
          ) : (
            filtered.map((g) => {
              const active = g.id === topic.id;
              const done = state.completedGrammarIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  onClick={() => {
                    setSelectedId(g.id);
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className={`w-full text-left p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EDF4F0]/90 dark:bg-emerald-500/15'
                      : 'hover:bg-black/[0.025] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#616763] dark:text-slate-400 font-mono">
                      {g.cefr} · {g.category}
                    </p>
                    <p className="text-sm font-medium text-[#1E2320] dark:text-slate-100 truncate mt-0.5">
                      {g.title}
                    </p>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-[#3B6D59] dark:text-emerald-400 shrink-0" />}
                </button>
              );
            })
          )}
        </aside>

        <div className="lg:col-span-8 space-y-6">
          <div className="glass-panel-strong rounded-2xl p-6 sm:p-8 space-y-5">
            <div>
              <p className="text-xs text-[#616763] dark:text-slate-400 font-mono">
                CEFR {topic.cefr} · {topic.category} · {topic.durationLabel}
              </p>
              <h2 className="font-editorial text-3xl text-[#1E2320] dark:text-slate-100 mt-1">
                {topic.title}
              </h2>
              {state.languageHint === 'en-bn' && (
                <p className="font-bangla text-sm text-[#24473B] dark:text-emerald-400 mt-1">
                  {topic.titleBangla}
                </p>
              )}
              <p className="text-sm text-[#525854] dark:text-slate-300 mt-3 leading-relaxed">
                {topic.summary}
              </p>
            </div>

            <div className="space-y-3.5 pt-4 border-t border-[var(--glass-border-subtle)]">
              {topic.rules.map((r, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[var(--glass-border-subtle)] space-y-1.5"
                >
                  <p className="text-sm font-semibold text-[#1E2320] dark:text-slate-100">{r.rule}</p>
                  <p className="text-sm italic text-[#2F3531] dark:text-slate-200">“{r.example}”</p>
                  {state.languageHint === 'en-bn' && (
                    <p className="text-xs font-bangla text-[#24473B] dark:text-emerald-400 pt-1">
                      {r.bangla}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100">
                Practice quiz ({topic.quiz.length} Qs)
              </h3>
              {quizSubmitted && (
                <span className="text-xs font-mono font-semibold text-[#24473B] dark:text-emerald-400 tabular-nums">
                  Score:{' '}
                  {topic.quiz.filter((q, idx) => quizAnswers[idx] === q.answer).length} /{' '}
                  {topic.quiz.length}
                </span>
              )}
            </div>

            {topic.quiz.map((q, idx) => {
              const chosen = quizAnswers[idx] || '';
              const ok = chosen === q.answer;
              return (
                <div
                  key={`${topic.id}-${idx}`}
                  className="space-y-2.5 pb-4 border-b border-[var(--glass-border-subtle)] last:border-b-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#1E2320] dark:text-slate-100">
                      {idx + 1}. {q.question}
                    </p>
                    {quizSubmitted &&
                      (ok ? (
                        <CheckCircle2 className="w-4 h-4 text-[#3B6D59] dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#B83A3A] dark:text-rose-400 shrink-0 mt-0.5" />
                      ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setQuizAnswers((p) => ({ ...p, [idx]: opt }))}
                        disabled={quizSubmitted}
                        className={`px-3.5 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                          chosen === opt
                            ? 'bg-[#EDF4F0] dark:bg-emerald-500/20 border-[#24473B] dark:border-emerald-400 text-[#1D3B31] dark:text-emerald-100 font-medium'
                            : 'glass-control text-[#3F4541] dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {quizSubmitted && (
                    <div className="space-y-1 pt-1 text-xs">
                      <p className={ok ? 'text-[#2D5F4B] dark:text-emerald-300' : 'text-[#A63A3A] dark:text-rose-300'}>
                        {ok ? 'Correct — ' : `Correct answer: ${q.answer}. `}
                        {q.explanation}
                      </p>
                      {state.languageHint === 'en-bn' && (
                        <div className="font-bangla text-[#24473B] dark:text-emerald-400 space-y-1 pt-0.5">
                          <p>{q.explanationBangla}</p>
                          {q.distractorNoteBangla && (
                            <p className="text-[11.5px] opacity-90">
                              <strong>অন্য অপশনগুলো কেন ভুল:</strong> {q.distractorNoteBangla}
                            </p>
                          )}
                          {q.grammarRuleBangla && (
                            <p className="text-[11.5px] opacity-90">
                              <strong>Grammar নিয়ম:</strong> {q.grammarRuleBangla}
                            </p>
                          )}
                          {(q.exampleEn || q.exampleBn) && (
                            <p className="text-[11.5px] opacity-90">
                              <strong>উদাহরণ:</strong> {q.exampleEn}{q.exampleBn ? ` — ${q.exampleBn}` : ''}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex items-center gap-3">
              {!quizSubmitted ? (
                <button
                  onClick={handleSubmitQuiz}
                  className="px-5 py-2.5 rounded-xl bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] dark:bg-emerald-500 dark:text-slate-950 cursor-pointer"
                >
                  Submit quiz &amp; log mistakes
                </button>
              ) : (
                <button
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="px-5 py-2.5 rounded-xl glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 cursor-pointer"
                >
                  Retry quiz
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
