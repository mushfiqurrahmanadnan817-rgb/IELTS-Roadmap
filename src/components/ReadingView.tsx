import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { READING_SETS } from '../data/content';
import { CEFR_ORDER, EXTENDED_READING_SETS } from '../data/englishEcosystem';
import { MASSIVE_READING_SETS } from '../data/massivePracticeBank';
import { explainClueApi, generatePracticeSetApi } from '../services/ai';
import type { CefrLevel, PracticeQuestion, ReadingSet } from '../types/ielts';

function isTrackB(cefr?: CefrLevel) {
  return cefr === 'B2+' || cefr === 'C1' || cefr === 'C2';
}

export function ReadingView() {
  const {
    state,
    activeTrack,
    setActiveTrack,
    cloudQuestionBank,
    markReadingDone,
    logPracticeSession,
    addMistakes,
  } = useStore();
  const [cefrFilter, setCefrFilter] = useState<'All' | CefrLevel>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [trackOnly, setTrackOnly] = useState<boolean>(true);
  const [generatedSets, setGeneratedSets] = useState<ReadingSet[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [activeSet, setActiveSet] = useState<ReadingSet | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [sessionSec, setSessionSec] = useState(0);
  const startedAtRef = useRef<number>(Date.now());
  const [aiNotes, setAiNotes] = useState<
    Record<string, { whatToListenFor: string; explanationBangla: string; nextTimeTip: string }>
  >({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const allSets: ReadingSet[] = useMemo(() => {
    const base: ReadingSet[] = READING_SETS.map((s) => ({
      ...s,
      cefr: s.level === 'Foundation' ? 'B1' : s.level === 'Intermediate' ? 'B2' : 'C1',
      source: 'curated',
    }));
    const cloud: ReadingSet[] = cloudQuestionBank
      .filter((q) => q.module === 'reading' && q.published)
      .map((q) => ({
        id: q.id,
        title: q.title,
        level: q.difficulty === 'Beginner' ? 'Foundation' : q.difficulty,
        cefr: q.cefr,
        topic: q.topic,
        questionType: q.questionType,
        durationMin: q.durationMin || 8,
        passage: (q.passage || '').split(/\n\n+/).filter(Boolean),
        vocabNotes: q.vocabNotes,
        grammarNote: q.grammarNote,
        source: 'cloud',
        questions: [
          {
            id: `${q.id}_q1`,
            prompt: q.prompt,
            type: q.questionType,
            options: q.options,
            answer: q.answer,
            clueQuote: q.passage ? q.passage.slice(0, 140) : '',
            explanation: q.explanation,
            explanationBangla: q.explanationBangla,
          },
        ],
      }));
    const map = new Map<string, ReadingSet>();
    [...generatedSets, ...MASSIVE_READING_SETS, ...EXTENDED_READING_SETS, ...base, ...cloud].forEach((s) =>
      map.set(s.id, s)
    );
    return Array.from(map.values());
  }, [cloudQuestionBank, generatedSets]);

  const questionTypes = useMemo(() => {
    const set = new Set<string>();
    allSets.forEach((s) => set.add(s.questionType));
    return Array.from(set);
  }, [allSets]);

  const visibleSets = useMemo(() => {
    const list = allSets.filter((s) => {
      if (trackOnly) {
        if (activeTrack === 'track-b' && !isTrackB(s.cefr)) return false;
        if (activeTrack === 'track-a' && isTrackB(s.cefr)) return false;
      }
      if (cefrFilter !== 'All' && s.cefr !== cefrFilter) return false;
      if (typeFilter !== 'All' && s.questionType !== typeFilter) return false;
      return true;
    });
    if (shuffleSeed === 0) return list;
    return [...list].sort((a, b) => {
      const ha = (a.id.charCodeAt(0) * 31 + a.id.length * 17 + shuffleSeed * 13) % 97;
      const hb = (b.id.charCodeAt(0) * 31 + b.id.length * 17 + shuffleSeed * 13) % 97;
      return ha - hb;
    });
  }, [allSets, trackOnly, activeTrack, cefrFilter, typeFilter, shuffleSeed]);

  const openSet = (set: ReadingSet) => {
    setActiveSet(set);
    setAnswers({});
    setSubmitted(false);
    setSessionSec(0);
    startedAtRef.current = Date.now();
  };

  const handleGenerateFresh = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const targetCefr: CefrLevel =
        cefrFilter !== 'All'
          ? cefrFilter
          : activeTrack === 'track-b'
          ? 'C1'
          : 'B2';
      const res = await generatePracticeSetApi({
        module: 'reading',
        track: activeTrack,
        cefr: targetCefr,
        questionCount: 4,
      });
      const fresh: ReadingSet = {
        id: res.id,
        title: res.title,
        level: activeTrack === 'track-b' ? 'IELTS Level' : 'Intermediate',
        cefr: res.cefr,
        topic: `${res.topic} · AI Fresh`,
        questionType: (res.questions[0]?.type || 'Multiple Choice') as PracticeQuestion['type'],
        durationMin: res.durationMin || 12,
        passage: res.passage && res.passage.length > 0 ? res.passage : ['Practice passage unavailable.'],
        vocabNotes: res.vocabNotes,
        grammarNote: res.grammarNote,
        source: 'cloud',
        questions: res.questions,
      };
      setGeneratedSets((prev) => [fresh, ...prev]);
      openSet(fresh);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate reading practice.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = () => {
    if (!activeSet) return;
    const elapsed = Math.max(10, Math.round((Date.now() - startedAtRef.current) / 1000));
    setSessionSec(elapsed);
    let correct = 0;
    const wrongItems: Parameters<typeof addMistakes>[0] = [];
    activeSet.questions.forEach((q) => {
      if ((answers[q.id] || '').trim().toLowerCase() === q.answer.trim().toLowerCase()) {
        correct += 1;
      } else {
        wrongItems.push({
          module: 'reading',
          source: `Reading · ${activeSet.title}`,
          original: `Answered "${answers[q.id] || 'blank'}"`,
          corrected: q.answer,
          type: q.type,
          explanation: q.explanation,
          explanationBangla: q.explanationBangla,
        });
      }
    });
    const pct = Math.round((correct / Math.max(1, activeSet.questions.length)) * 100);
    markReadingDone(activeSet.id, pct);
    logPracticeSession({
      module: 'reading',
      track: isTrackB(activeSet.cefr) ? 'track-b' : 'track-a',
      cefr: activeSet.cefr || 'B2',
      totalQuestions: activeSet.questions.length,
      correctCount: correct,
      durationSec: elapsed,
      scorePct: pct,
    });
    if (wrongItems.length > 0) addMistakes(wrongItems);
    setSubmitted(true);
  };

  const handleExplainAi = async (q: PracticeQuestion) => {
    if (!activeSet) return;
    setLoadingId(q.id);
    try {
      const res = await explainClueApi({
        module: 'Reading',
        question: q.prompt,
        correctAnswer: q.answer,
        userAnswer: answers[q.id] || '',
        excerpt: activeSet.passage.join('\n\n'),
      });
      setAiNotes((prev) => ({
        ...prev,
        [q.id]: {
          whatToListenFor: res.whatToListenFor,
          explanationBangla: res.explanationBangla,
          nextTimeTip: res.nextTimeTip,
        },
      }));
    } catch {
      // Built-in clue remains displayed
    } finally {
      setLoadingId(null);
    }
  };

  if (activeSet) {
    const score = activeSet.questions.filter(
      (q) => (answers[q.id] || '').trim().toLowerCase() === q.answer.trim().toLowerCase()
    ).length;
    const pct = Math.round((score / Math.max(1, activeSet.questions.length)) * 100);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--glass-border-subtle)]">
          <button
            onClick={() => {
              setActiveSet(null);
              setAnswers({});
              setSubmitted(false);
            }}
            className="inline-flex items-center gap-2 text-sm text-[#4B514D] dark:text-slate-300 hover:text-[#1E2320] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Reading Practice
          </button>
          <span className="text-xs text-[#616763] dark:text-slate-400 font-mono tabular-nums">
            {isTrackB(activeSet.cefr) ? 'Track B (8.0–9.0)' : 'Track A (6.0–7.5)'} · {activeSet.cefr || activeSet.level} · {activeSet.questionType} · {activeSet.durationMin} min
          </span>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            <article className="glass-panel-strong rounded-2xl p-6 sm:p-8 space-y-4">
              {activeSet.topic && (
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3B6D59] dark:text-emerald-400">
                  {activeSet.topic}
                </p>
              )}
              <h1 className="font-editorial text-3xl text-[#1E2320] dark:text-slate-100">
                {activeSet.title}
              </h1>
              <p className="text-[11px] text-[#616763] dark:text-slate-400">
                Double-click or highlight any English word to open the full EN–BN dictionary popup.
              </p>
              <div className="space-y-4 text-[15.5px] leading-[1.82] text-[#2B302D] dark:text-slate-200">
                {activeSet.passage.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </article>

            {submitted && (activeSet.vocabNotes?.length || activeSet.grammarNote) && (
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#24473B] dark:text-emerald-400">
                  <BookOpen className="w-4 h-4" />
                  Vocabulary &amp; Grammar Analysis
                </div>
                {activeSet.vocabNotes && activeSet.vocabNotes.length > 0 && (
                  <div className="divide-y divide-[var(--glass-border-subtle)]">
                    {activeSet.vocabNotes.map((v, i) => (
                      <div key={i} className="py-2 text-sm flex flex-wrap justify-between gap-2">
                        <span className="font-semibold text-[#1E2320] dark:text-slate-100">{v.word}</span>
                        <span className="font-bangla text-[#24473B] dark:text-emerald-400 text-xs">{v.bangla}</span>
                        <span className="w-full text-xs text-[#5C6660] dark:text-slate-300">{v.meaning}</span>
                      </div>
                    ))}
                  </div>
                )}
                {activeSet.grammarNote && (
                  <p className="text-xs text-[#3F4541] dark:text-slate-200 bg-white/55 dark:bg-white/[0.04] border border-[var(--glass-border-subtle)] p-3 rounded-xl">
                    <span className="font-semibold text-[#1E2320] dark:text-slate-100">Grammar Note:</span>{' '}
                    {activeSet.grammarNote}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            {activeSet.questions.map((q, idx) => {
              const userVal = answers[q.id] || '';
              const isCorrect = userVal.trim().toLowerCase() === q.answer.trim().toLowerCase();
              const aiNote = aiNotes[q.id];

              return (
                <div key={q.id} className="glass-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#1E2320] dark:text-slate-100">
                      <span className="font-mono text-[#7C827D] mr-1.5">{idx + 1}.</span>
                      {q.prompt}
                    </p>
                    {submitted &&
                      (isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#3B6D59] dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#B83A3A] dark:text-rose-400 shrink-0 mt-0.5" />
                      ))}
                  </div>

                  {q.options && q.options.length > 0 ? (
                    <div className="space-y-2">
                      {q.options.map((opt) => (
                        <button
                          key={opt}
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs border transition-colors cursor-pointer ${
                            userVal === opt
                              ? 'bg-[#EDF4F0] dark:bg-emerald-500/20 border-[#24473B] dark:border-emerald-400 text-[#1D3B31] dark:text-emerald-100 font-medium'
                              : 'glass-control text-[#3F4541] dark:text-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      disabled={submitted}
                      value={userVal}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Type your answer…"
                      className="glass-input w-full px-3 py-2 rounded-xl text-sm"
                    />
                  )}

                  {submitted && (
                    <div className="pt-3 border-t border-[var(--glass-border-subtle)] space-y-2 text-xs">
                      <p className="text-[#1E2320] dark:text-slate-100">
                        <span className="font-semibold">Correct answer:</span> {q.answer}
                      </p>
                      {q.clueQuote && (
                        <p className="text-[#525854] dark:text-slate-300 italic">Clue: “{q.clueQuote}”</p>
                      )}
                      <p className="text-[#3F4541] dark:text-slate-200">
                        {aiNote?.whatToListenFor || q.explanation}
                      </p>
                      <div className="font-bangla text-[#1D3B31] dark:text-emerald-200 bg-[#EDF4F0]/75 dark:bg-emerald-500/15 p-3 rounded-xl space-y-1.5">
                        <p>{aiNote?.explanationBangla || q.explanationBangla}</p>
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
                      </div>
                      {q.exampleEn && (
                        <div className="text-[11.5px] bg-white/50 dark:bg-white/[0.04] p-2.5 rounded-xl space-y-0.5">
                          <p className="italic text-[#1E2320] dark:text-slate-200">“{q.exampleEn}”</p>
                          {q.exampleBn && (
                            <p className="font-bangla text-[#24473B] dark:text-emerald-400">{q.exampleBn}</p>
                          )}
                        </div>
                      )}
                      {!aiNote && (
                        <button
                          onClick={() => handleExplainAi(q)}
                          disabled={loadingId === q.id}
                          className="inline-flex items-center gap-1.5 text-[#24473B] dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          {loadingId === q.id ? 'Generating clue breakdown…' : 'Deepen clue explanation'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {!submitted ? (
              <button
                onClick={handleSubmit}
                className="w-full py-2.5 px-4 rounded-xl bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-sm font-medium hover:bg-[#1B372E] transition-colors cursor-pointer"
              >
                Check answers &amp; log mistakes
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-[#EDF4F0] dark:bg-emerald-500/20 text-[#1D3B31] dark:text-emerald-100 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium tabular-nums">
                  Score: {score}/{activeSet.questions.length} ({pct}%) · {sessionSec}s
                </span>
                <button
                  onClick={() => {
                    setAnswers({});
                    setSubmitted(false);
                    startedAtRef.current = Date.now();
                  }}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Retry set
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320] dark:text-slate-100">
            Reading <span className="italic font-normal text-[#3B6D59] dark:text-emerald-400">Practice.</span>
          </h1>
          <p className="text-sm text-[#525854] dark:text-slate-300 mt-1.5">
            {activeTrack === 'track-b'
              ? 'Track B (Band 8.0–9.0 · C1–C2): inference, paraphrasing, nuanced academic passages & Bengali distractor notes.'
              : 'Track A (Band 6.0–7.5 · B1–B2): core comprehension, paraphrasing strategies & detailed Bengali explanations.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShuffleSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
          <button
            type="button"
            onClick={handleGenerateFresh}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {generating ? 'Generating…' : 'Generate Fresh Set (AI)'}
          </button>
        </div>
      </div>

      {genError && (
        <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-rose-950/50 border border-[#F2CCCC] text-xs text-[#9B2C2C] dark:text-rose-200">
          {genError}
        </div>
      )}

      {/* Track A/B + CEFR + Type filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 glass-control rounded-xl">
          <button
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={cefrFilter}
            onChange={(e) => {
              setCefrFilter(e.target.value as 'All' | CefrLevel);
              setTrackOnly(false);
            }}
            className="glass-input px-3 py-1.5 text-xs rounded-xl"
            aria-label="Filter by CEFR"
          >
            <option value="All">All CEFR</option>
            {CEFR_ORDER.map((lv) => (
              <option key={lv} value={lv}>
                CEFR {lv}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="glass-input px-3 py-1.5 text-xs rounded-xl"
            aria-label="Filter by question type"
          >
            <option value="All">All question types</option>
            {questionTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-[#616763] dark:text-slate-400 tabular-nums">
          Practice passages ({visibleSets.length}) · Plus unlimited AI generation
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleSets.length === 0 ? (
            <p className="text-sm text-[#616763] dark:text-slate-400 col-span-full py-6">
              No curated passages match that filter yet — click “Generate Fresh Set (AI)” above or switch to “All Tracks”.
            </p>
          ) : (
            visibleSets.map((set) => {
              const done = state.completedReadingIds.includes(set.id);
              return (
                <div
                  key={set.id}
                  className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#616763] dark:text-slate-400">
                      <span className="font-mono font-semibold text-[#3B6D59] dark:text-emerald-400">
                        {isTrackB(set.cefr) ? 'Track B' : 'Track A'} · {set.cefr || set.level}
                      </span>
                      <span className="tabular-nums">{set.durationMin} min</span>
                    </div>
                    <h3 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100 mt-2 leading-snug">
                      {set.title}
                    </h3>
                    <p className="text-xs text-[#616763] dark:text-slate-400 mt-1.5">
                      {set.questionType} · {set.questions.length} Q{set.questions.length === 1 ? '' : 's'}
                      {set.source === 'cloud' ? ' · Cloud/AI' : ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--glass-border-subtle)]">
                    <button
                      onClick={() => openSet(set)}
                      className="px-4 py-2 rounded-xl bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-medium hover:bg-[#1B372E] transition-colors cursor-pointer"
                    >
                      {done ? 'Review set' : 'Start set'}
                    </button>
                    <span className="text-xs text-[#616763] dark:text-slate-400">
                      {done ? 'Completed' : 'Not started'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
