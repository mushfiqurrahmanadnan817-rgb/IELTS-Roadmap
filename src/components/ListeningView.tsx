import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Headphones,
  Loader2,
  Lock,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LISTENING_SETS } from '../data/content';
import { CEFR_ORDER, EXTENDED_LISTENING_SETS } from '../data/englishEcosystem';
import { MASSIVE_LISTENING_SETS } from '../data/massivePracticeBank';
import { explainClueApi, generatePracticeSetApi } from '../services/ai';
import { ListeningMapSvg } from './ListeningMapSvg';
import type { CefrLevel, ListeningAccent, ListeningSet, PracticeQuestion } from '../types/ielts';

const DICTATION_SENTENCES = [
  { text: 'The new botanical wing opens next Thursday at quarter past nine.', hint: 'Opening time & day' },
  { text: 'Students should submit their revised bibliography before Friday afternoon.', hint: 'Academic deadline' },
  { text: 'Urban green corridors significantly mitigate summer heat island effects.', hint: 'Band 8 academic sentence' },
  { text: 'Please leave your student identity card at the reception desk on arrival.', hint: 'Section 1 instruction' },
  { text: 'Renewable microgrids reduce transmission losses across remote coastal villages.', hint: 'Section 4 lecture' },
];

const ACCENT_LABELS: Record<ListeningAccent, string> = {
  'en-GB': 'British (UK)',
  'en-US': 'American (US)',
  'en-AU': 'Australian (AU)',
};

function isTrackB(cefr?: CefrLevel) {
  return cefr === 'B2+' || cefr === 'C1' || cefr === 'C2';
}

export function ListeningView() {
  const {
    state,
    activeTrack,
    setActiveTrack,
    cloudQuestionBank,
    markListeningDone,
    logPracticeSession,
    addMistakes,
  } = useStore();
  const [cefr, setCefr] = useState<'All' | CefrLevel>('All');
  const [labMode, setLabMode] = useState<'tests' | 'dictation' | 'map'>('tests');
  const [dictIdx, setDictIdx] = useState(0);
  const [dictInput, setDictInput] = useState('');
  const [dictChecked, setDictChecked] = useState(false);
  const [slowTurtle, setSlowTurtle] = useState(false);
  const [trackOnly, setTrackOnly] = useState<boolean>(true);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [generatedSets, setGeneratedSets] = useState<ListeningSet[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [activeSet, setActiveSet] = useState<ListeningSet | null>(null);
  const [accent, setAccent] = useState<ListeningAccent>('en-GB');
  const [rate, setRate] = useState(0.95);
  const [examMode, setExamMode] = useState(false);
  const [hasPlayedExam, setHasPlayedExam] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [sessionSec, setSessionSec] = useState(0);
  const startedAtRef = useRef<number>(Date.now());
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(null);
  const [aiClue, setAiClue] = useState<{
    whatToListenFor: string;
    nextTimeTip: string;
    explanationBangla: string;
  } | null>(null);
  const [loadingClue, setLoadingClue] = useState(false);

  const allSets: ListeningSet[] = useMemo(() => {
    const cloud: ListeningSet[] = cloudQuestionBank
      .filter((q) => q.module === 'listening' && q.published)
      .map((q) => ({
        id: q.id,
        title: q.title,
        level: q.difficulty === 'Beginner' ? 'Foundation' : q.difficulty,
        cefr: q.cefr,
        category: q.topic || 'Cloud Audio Drill',
        durationLabel: `${q.durationMin || 2} min`,
        accent: q.accent || 'en-GB',
        audioUrl: q.audioUrl,
        questionType: q.questionType,
        source: 'cloud',
        transcript: (q.transcript || '')
          .split(/\n+/)
          .filter(Boolean)
          .map((line, i) => ({
            speaker: `Speaker ${i % 2 === 0 ? 'A' : 'B'}`,
            time: `0:${String(i * 12).padStart(2, '0')}`,
            text: line,
            isClue: true,
            questionId: `${q.id}_q1`,
          })),
        questions: [
          {
            id: `${q.id}_q1`,
            prompt: q.prompt,
            type: q.questionType,
            options: q.options,
            answer: q.answer,
            clueQuote: (q.transcript || '').slice(0, 140),
            explanation: q.explanation,
            explanationBangla: q.explanationBangla,
          },
        ],
      }));
    const map = new Map<string, ListeningSet>();
    [...generatedSets, ...MASSIVE_LISTENING_SETS, ...EXTENDED_LISTENING_SETS, ...LISTENING_SETS, ...cloud].forEach((s) =>
      map.set(s.id, s)
    );
    return Array.from(map.values());
  }, [cloudQuestionBank, generatedSets]);

  const filtered = useMemo(() => {
    const list = allSets.filter((l) => {
      if (trackOnly) {
        if (activeTrack === 'track-b' && !isTrackB(l.cefr)) return false;
        if (activeTrack === 'track-a' && isTrackB(l.cefr)) return false;
      }
      if (cefr !== 'All' && l.cefr !== cefr) return false;
      return true;
    });
    if (shuffleSeed === 0) return list;
    return [...list].sort((a, b) => {
      const ha = (a.id.charCodeAt(0) * 31 + a.id.length * 17 + shuffleSeed * 19) % 97;
      const hb = (b.id.charCodeAt(0) * 31 + b.id.length * 17 + shuffleSeed * 19) % 97;
      return ha - hb;
    });
  }, [allSets, trackOnly, activeTrack, cefr, shuffleSeed]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
  };

  const playTranscript = (set: ListeningSet, startIdx = 0) => {
    if (examMode && hasPlayedExam) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setPlaying(true);
    if (examMode) setHasPlayedExam(true);

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(accent.toLowerCase())
    );

    let idx = startIdx;
    const speakNext = () => {
      if (idx >= set.transcript.length) {
        setPlaying(false);
        return;
      }
      const line = set.transcript[idx];
      setActiveLineIdx(idx);
      const utter = new SpeechSynthesisUtterance(line.text);
      utter.rate = rate;
      utter.lang = accent;
      if (matchedVoice) utter.voice = matchedVoice;
      utter.onend = () => {
        idx += 1;
        speakNext();
      };
      utter.onerror = () => setPlaying(false);
      window.speechSynthesis.speak(utter);
    };
    speakNext();
  };

  const openSet = (set: ListeningSet) => {
    stopAudio();
    setActiveSet(set);
    setAccent(set.accent || 'en-GB');
    setAnswers({});
    setSubmitted(false);
    setSessionSec(0);
    startedAtRef.current = Date.now();
    setAiClue(null);
    setFocusedQuestionId(null);
    setHasPlayedExam(false);
  };

  const handleGenerateFresh = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const targetCefr: CefrLevel =
        cefr !== 'All' ? cefr : activeTrack === 'track-b' ? 'C1' : 'B2';
      const res = await generatePracticeSetApi({
        module: 'listening',
        track: activeTrack,
        cefr: targetCefr,
        questionCount: 4,
      });
      const fresh: ListeningSet = {
        id: res.id,
        title: res.title,
        level: activeTrack === 'track-b' ? 'IELTS Level' : 'Intermediate',
        cefr: res.cefr,
        category: `${res.topic} · AI Fresh`,
        durationLabel: `${res.durationMin || 3} min`,
        accent: res.accent || 'en-GB',
        pronunciationNote: res.pronunciationNote,
        questionType: (res.questions[0]?.type || 'Multiple Choice') as PracticeQuestion['type'],
        source: 'cloud',
        transcript:
          res.transcript && res.transcript.length > 0
            ? res.transcript
            : [{ speaker: 'Speaker', time: '0:00', text: 'Audio transcript unavailable.' }],
        questions: res.questions,
      };
      setGeneratedSets((prev) => [fresh, ...prev]);
      openSet(fresh);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate listening practice.');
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
      const ok = (answers[q.id] || '').trim().toLowerCase() === q.answer.trim().toLowerCase();
      if (ok) correct += 1;
      else {
        wrongItems.push({
          module: 'listening',
          source: `Listening · ${activeSet.title}`,
          original: `Answered "${answers[q.id] || 'blank'}"`,
          corrected: q.answer,
          type: 'Listening Clue / Distractor',
          explanation: q.explanation,
          explanationBangla: q.explanationBangla,
        });
      }
    });
    const pct = Math.round((correct / Math.max(1, activeSet.questions.length)) * 100);
    markListeningDone(activeSet.id, pct);
    logPracticeSession({
      module: 'listening',
      track: isTrackB(activeSet.cefr) ? 'track-b' : 'track-a',
      cefr: activeSet.cefr || 'B2',
      totalQuestions: activeSet.questions.length,
      correctCount: correct,
      durationSec: elapsed,
      scorePct: pct,
    });
    if (wrongItems.length > 0) addMistakes(wrongItems);
    setSubmitted(true);
    setFocusedQuestionId(activeSet.questions[0]?.id ?? null);
  };

  const handleShowClue = async (q: PracticeQuestion) => {
    if (!activeSet) return;
    setFocusedQuestionId(q.id);
    setAiClue(null);
    setLoadingClue(true);
    try {
      const res = await explainClueApi({
        module: 'Listening',
        question: q.prompt,
        correctAnswer: q.answer,
        userAnswer: answers[q.id] || '',
        excerpt: activeSet.transcript.map((l) => `${l.speaker}: ${l.text}`).join('\n'),
      });
      setAiClue(res);
    } catch {
      // Built-in clue remains displayed
    } finally {
      setLoadingClue(false);
    }
  };

  if (activeSet) {
    const locked = examMode && hasPlayedExam && !playing && !submitted;
    const score = activeSet.questions.filter(
      (q) => (answers[q.id] || '').trim().toLowerCase() === q.answer.trim().toLowerCase()
    ).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--glass-border-subtle)]">
          <button
            onClick={() => {
              stopAudio();
              setActiveSet(null);
            }}
            className="inline-flex items-center gap-2 text-sm text-[#4B514D] dark:text-slate-300 hover:text-[#1E2320] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Listening
          </button>
          <span className="text-xs text-[#616763] dark:text-slate-400 font-mono tabular-nums">
            {isTrackB(activeSet.cefr) ? 'Track B (8.0–9.0)' : 'Track A (6.0–7.5)'} · {activeSet.cefr} · {activeSet.durationLabel}
          </span>
        </div>

        {/* Audio Bar */}
        <div className="glass-panel-strong rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => (playing ? stopAudio() : playTranscript(activeSet, 0))}
                disabled={locked}
                className="w-11 h-11 rounded-full bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center hover:bg-[#1B372D] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                aria-label={playing ? 'Pause audio' : 'Play audio'}
              >
                {locked ? <Lock className="w-4 h-4" /> : playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <div>
                <h1 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100">
                  {activeSet.title}
                </h1>
                <p className="text-xs text-[#616763] dark:text-slate-400">
                  {locked
                    ? 'Exam mode: audio can only be played once.'
                    : playing
                    ? `Playing in ${ACCENT_LABELS[accent]} at ${rate}x…`
                    : `Ready · ${ACCENT_LABELS[accent]}`}
                </p>
              </div>
            </div>

            {!submitted ? (
              <button
                onClick={handleSubmit}
                className="px-4 py-2 rounded-xl bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-medium cursor-pointer"
              >
                Finish &amp; review clues
              </button>
            ) : (
              <span className="text-xs font-mono font-semibold text-[#24473B] dark:text-emerald-400 tabular-nums">
                Score: {score}/{activeSet.questions.length} · {sessionSec}s
              </span>
            )}
          </div>

          {activeSet.audioUrl && <audio controls src={activeSet.audioUrl} className="w-full h-10" />}

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--glass-border-subtle)] text-xs">
            <div className="flex rounded-lg glass-control p-0.5">
              {(['en-GB', 'en-US', 'en-AU'] as ListeningAccent[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setAccent(code);
                  }}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    accent === code
                      ? 'bg-[#24473B] text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-[#616763] dark:text-slate-300'
                  }`}
                >
                  {code === 'en-GB' ? 'UK' : code === 'en-US' ? 'US' : 'AU'}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 text-[#5C6660] dark:text-slate-300">
              Speed
              <select
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="glass-input rounded-lg px-2 py-1 font-mono"
              >
                <option value={0.8}>0.8x</option>
                <option value={0.95}>1.0x</option>
                <option value={1.15}>1.15x</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => {
                setExamMode((v) => !v);
                setHasPlayedExam(false);
              }}
              className={`ml-auto px-3 py-1 rounded-lg border transition cursor-pointer ${
                examMode
                  ? 'border-[#A66E38] bg-[#FDF7EC] dark:bg-amber-950/40 text-[#7A5119] dark:text-amber-300 font-medium'
                  : 'glass-control text-[#5C6660] dark:text-slate-300'
              }`}
            >
              {examMode ? 'Exam Mode (Single Play)' : 'Practice Mode (Replay OK)'}
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--glass-border-subtle)]">
              <h2 className="text-sm font-semibold text-[#1E2320] dark:text-slate-100">
                {submitted ? 'Highlighted Transcript' : 'Transcript (revealed after submit)'}
              </h2>
              <span className="text-[11px] text-[#7C827D] dark:text-slate-400">
                {submitted ? 'Double-click any word for EN–BN popup' : examMode ? 'Exam mode' : 'Practice mode'}
              </span>
            </div>

            {submitted ? (
              <div className="space-y-3">
                {activeSet.pronunciationNote && (
                  <p className="text-xs text-[#24473B] dark:text-emerald-200 bg-[#EDF4F0]/80 dark:bg-emerald-500/15 p-3 rounded-xl">
                    <span className="font-semibold">Accent &amp; Pronunciation Tip:</span>{' '}
                    {activeSet.pronunciationNote}
                  </p>
                )}
                {activeSet.transcript.map((line, idx) => {
                  const isClue =
                    line.isClue && (!focusedQuestionId || !line.questionId || line.questionId === focusedQuestionId);
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl text-sm transition-colors ${
                        isClue
                          ? 'bg-[#FBF0D9] dark:bg-amber-950/35 text-[#1E2320] dark:text-amber-100'
                          : activeLineIdx === idx
                          ? 'bg-[#EBF2F7] dark:bg-sky-950/40'
                          : 'bg-white/55 dark:bg-white/[0.04] text-[#3F4541] dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[11px] text-[#616763] dark:text-slate-400 mb-1">
                        <span className="font-mono tabular-nums">{line.time}</span>
                        <span>·</span>
                        <span className="font-medium">{line.speaker}</span>
                      </div>
                      <p className="leading-relaxed">{line.text}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center space-y-2 text-sm text-[#616763] dark:text-slate-300">
                <Headphones className="w-7 h-7 mx-auto text-[#4A749C] dark:text-sky-400" />
                <p>Listen carefully and answer the questions on the right.</p>
                <p className="text-xs text-[#7C827D] dark:text-slate-400">
                  Transcript and accent clues unlock after you finish the exercise.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-4">
            {activeSet.questions.map((q, idx) => {
              const userVal = answers[q.id] || '';
              const ok = userVal.trim().toLowerCase() === q.answer.trim().toLowerCase();
              const isFocused = focusedQuestionId === q.id;

              return (
                <div key={q.id} className="glass-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-[#1E2320] dark:text-slate-100">
                      <span className="font-mono text-[#7C827D] mr-1.5">{idx + 1}.</span>
                      {q.prompt}
                    </p>
                    {submitted &&
                      (ok ? (
                        <CheckCircle2 className="w-4 h-4 text-[#3B6D59] dark:text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#B83A3A] dark:text-rose-400 shrink-0" />
                      ))}
                  </div>

                  {q.options && q.options.length > 0 ? (
                    <div className="space-y-2">
                      {q.options.map((opt) => (
                        <button
                          key={opt}
                          disabled={submitted}
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                          className={`w-full text-left px-3.5 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                            userVal === opt
                              ? 'bg-[#EBF2F7] dark:bg-sky-500/20 border-[#4A749C] dark:border-sky-400 text-[#1E2320] dark:text-sky-100 font-medium'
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
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Write your answer…"
                      className="glass-input w-full px-3 py-2 rounded-xl text-sm"
                    />
                  )}

                  {submitted && (
                    <div className="pt-3 border-t border-[var(--glass-border-subtle)] space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[#1E2320] dark:text-slate-100">
                          Accepted answer: <strong>{q.answer}</strong>
                        </span>
                        <button
                          onClick={() => handleShowClue(q)}
                          className="px-2.5 py-1 rounded-lg bg-[#FBF0D9] dark:bg-amber-950/50 text-[#7A5119] dark:text-amber-300 font-medium cursor-pointer"
                        >
                          Listening clue
                        </button>
                      </div>

                      <div className="p-3 rounded-xl bg-white/55 dark:bg-white/[0.04] border border-[var(--glass-border-subtle)] space-y-1.5">
                        <p className="font-semibold text-[#1E2320] dark:text-slate-100">What to listen for</p>
                        <p className="text-[#525854] dark:text-slate-300">
                          {isFocused && aiClue ? aiClue.whatToListenFor : q.explanation}
                        </p>
                        {isFocused && loadingClue && (
                          <p className="text-[#7C827D]">Analyzing distractor trap…</p>
                        )}
                        {isFocused && aiClue && (
                          <p className="text-[#3F4541] dark:text-slate-200 pt-1">
                            <span className="font-semibold">Next time:</span> {aiClue.nextTimeTip}
                          </p>
                        )}
                        <div className="font-bangla text-[#24473B] dark:text-emerald-300 pt-1 space-y-1">
                          <p>{isFocused && aiClue ? aiClue.explanationBangla : q.explanationBangla}</p>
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
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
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
            Listening <span className="italic font-normal text-[#4A749C] dark:text-sky-400">Practice.</span>
          </h1>
          <p className="text-sm text-[#525854] dark:text-slate-300 mt-1.5">
            British, American &amp; Australian accents with Exam Mode, distractor breakdowns, and unlimited AI generation.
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
            {generating ? 'Generating…' : 'Generate Fresh Audio (AI)'}
          </button>
        </div>
      </div>

      {genError && (
        <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-rose-950/50 border border-[#F2CCCC] text-xs text-[#9B2C2C] dark:text-rose-200">
          {genError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 glass-control rounded-xl">
          {([
            { id: 'tests' as const, label: 'Practice Tests' },
            { id: 'dictation' as const, label: 'Dictation Lab' },
            { id: 'map' as const, label: 'Map Labelling' },
          ]).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLabMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                labMode === tab.id ? 'bg-[#0284C7] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {labMode === 'dictation' && (() => {
        const cur = DICTATION_SENTENCES[dictIdx % DICTATION_SENTENCES.length];
        const targetWords = cur.text.replace(/[.,]/g, '').toLowerCase().split(/\s+/);
        const userWords = dictInput.replace(/[.,]/g, '').toLowerCase().trim().split(/\s+/).filter(Boolean);
        const playDict = () => {
          if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(cur.text);
          u.lang = accent;
          u.rate = slowTurtle ? 0.68 : 0.96;
          window.speechSynthesis.speak(u);
        };
        return (
          <div className="glass-panel-strong rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl text-[var(--text-primary)]">Dictation Practice</h2>
                <p className="text-xs text-[var(--text-muted)]">Hint: {cur.hint} · Sentence {dictIdx + 1}/{DICTATION_SENTENCES.length}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSlowTurtle((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs cursor-pointer ${
                    slowTurtle ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-medium' : 'glass-control'
                  }`}
                >
                  {slowTurtle ? '0.7x Slow' : '1.0x Normal'}
                </button>
                <button
                  onClick={playDict}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" /> Play Audio
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1 h-12 px-3 rounded-xl bg-emerald-500/10">
              {Array.from({ length: 42 }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-full bg-emerald-500/60"
                  style={{ height: `${22 + ((i * 19) % 66)}%` }}
                />
              ))}
            </div>

            <input
              type="text"
              value={dictInput}
              onChange={(e) => setDictInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) playDict();
                else if (e.key === 'Enter') setDictChecked(true);
              }}
              placeholder="Type exactly what the speaker says… (Ctrl+Enter to replay)"
              className="glass-input w-full px-4 py-3 rounded-xl text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--text-muted)]">Press Enter to check · Ctrl+Enter to replay</span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setDictIdx((i) => (i + 1) % DICTATION_SENTENCES.length);
                    setDictInput('');
                    setDictChecked(false);
                  }}
                  className="px-4 py-2 rounded-xl glass-control text-xs font-medium cursor-pointer"
                >
                  Skip / Next
                </button>
                <button
                  onClick={() => setDictChecked(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium cursor-pointer"
                >
                  Check Answer
                </button>
              </div>
            </div>

            {dictChecked && (
              <div className="pt-4 border-t border-[var(--glass-border-subtle)] space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {targetWords.map((w, i) => {
                    const matched = userWords[i] === w;
                    return (
                      <span
                        key={i}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono ${
                          matched
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {w} {matched ? '✓' : '✗'}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">Correct sentence: “{cur.text}”</p>
              </div>
            )}
          </div>
        );
      })()}

      {labMode === 'map' && (
        <div className="glass-panel-strong rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl text-[var(--text-primary)]">Section 2 Map / Plan Labelling</h2>
              <p className="text-xs text-[var(--text-muted)]">Practice directional vocabulary (opposite, adjacent to, north-east corner). Full generated map tests live inside 80×4 Test Bank.</p>
            </div>
          </div>
          <ListeningMapSvg />
        </div>
      )}

      {labMode === 'tests' && (
      <>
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

        <select
          value={cefr}
          onChange={(e) => {
            setCefr(e.target.value as 'All' | CefrLevel);
            setTrackOnly(false);
          }}
          className="glass-input px-3 py-1.5 text-xs rounded-xl"
          aria-label="Filter CEFR"
        >
          <option value="All">All CEFR</option>
          {CEFR_ORDER.map((lv) => (
            <option key={lv} value={lv}>
              CEFR {lv}
            </option>
          ))}
        </select>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <button
            key={item.id}
            onClick={() => openSet(item)}
            className="text-left glass-panel rounded-2xl p-6 hover:border-[#24473B]/40 transition-colors space-y-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-[#616763] dark:text-slate-400">
              <span className="font-mono font-semibold text-[#4A749C] dark:text-sky-400">
                {isTrackB(item.cefr) ? 'Track B' : 'Track A'} · {item.cefr} · {(item.accent || 'en-GB').replace('en-', '')}
              </span>
              <span className="tabular-nums">{item.durationLabel}</span>
            </div>
            <h3 className="font-editorial text-xl text-[#1E2320] dark:text-slate-100">{item.title}</h3>
            <p className="text-xs text-[#525854] dark:text-slate-300">
              {item.category} · {item.questionType}
              {item.source === 'cloud' ? ' · Cloud/AI' : ''}
            </p>
            <div className="pt-2 text-xs font-medium text-[#24473B] dark:text-emerald-400 inline-flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5" />
              {state.completedListeningIds.includes(item.id)
                ? 'Review audio & transcript'
                : 'Open audio & questions'}
            </div>
          </button>
        ))}
      </div>
      </>
      )}
    </div>
  );
}
