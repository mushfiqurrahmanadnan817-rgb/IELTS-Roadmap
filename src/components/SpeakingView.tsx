import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Square } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SPEAKING_PROMPT_BANK, type SpeakingPromptItem } from '../data/massivePracticeBank';
import { evaluateSpeakingApi } from '../services/ai';
import type { CefrLevel, SpeakingEvaluation } from '../types/ielts';

const SPEAKING_TABS: Array<SpeakingPromptItem['part']> = [
  'Part 1',
  'Part 2',
  'Part 3',
  'Daily',
  'Interview',
  'Academic Discussion',
];

interface SpeechRecInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SpeakingView() {
  const { state, addSpeakingSubmission } = useStore();
  const [partTab, setPartTab] = useState<SpeakingPromptItem['part']>('Part 1');
  const [cefrFilter, setCefrFilter] = useState<'All' | CefrLevel>('All');
  const [promptIdx, setPromptIdx] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SpeakingEvaluation | null>(
    state.speakingSubmissions[0]?.evaluation ?? null
  );
  const recRef = useRef<SpeechRecInstance | null>(null);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const promptsForTab = useMemo(() => {
    return SPEAKING_PROMPT_BANK.filter((p) => {
      if (p.part !== partTab) return false;
      if (cefrFilter !== 'All' && p.cefr !== cefrFilter) return false;
      return true;
    });
  }, [partTab, cefrFilter]);

  const activeItem = promptsForTab[promptIdx] || promptsForTab[0] || SPEAKING_PROMPT_BANK[0];

  const availableCefrs = useMemo(() => {
    const set = new Set<CefrLevel>();
    SPEAKING_PROMPT_BANK.filter((p) => p.part === partTab).forEach((p) => set.add(p.cefr));
    return Array.from(set);
  }, [partTab]);

  const toggleRecording = () => {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const RecCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecCtor) {
      setError('Live microphone transcription is not available in this browser. You can type or paste your spoken answer below.');
      return;
    }

    setError(null);
    const rec = new RecCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let full = '';
      for (let i = 0; i < event.results.length; i += 1) {
        full += event.results[i][0].transcript + ' ';
      }
      setTranscript(full.trim());
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);
    recRef.current = rec;
    setSeconds(0);
    setRecording(true);
    rec.start();
  };

  const handleEvaluate = async () => {
    setError(null);
    setLoading(true);
    try {
      const apiPart: 'Part 1' | 'Part 2' | 'Part 3' =
        activeItem.part === 'Part 2' ? 'Part 2' : activeItem.part === 'Part 3' || activeItem.part === 'Academic Discussion' ? 'Part 3' : 'Part 1';
      const ev = await evaluateSpeakingApi({
        part: apiPart,
        question: activeItem.prompt,
        transcript,
        durationSec: Math.max(15, seconds),
      });
      setResult(ev);
      addSpeakingSubmission({
        id: `sp-${Date.now()}`,
        part: apiPart,
        question: activeItem.prompt,
        transcript,
        durationSec: Math.max(15, seconds),
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        evaluation: ev,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to evaluate speaking response.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320] dark:text-slate-100">
            Speaking <span className="italic font-normal text-[#7B5B8A] dark:text-violet-400">Studio.</span>
          </h1>
          <p className="text-sm text-[#525854] dark:text-slate-300 mt-1.5">
            {SPEAKING_PROMPT_BANK.length} prompts covering IELTS Parts 1–3, Daily English, Job Interviews, and Academic Discussions.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 glass-control rounded-xl overflow-x-auto max-w-full">
          {SPEAKING_TABS.map((p) => (
            <button
              key={p}
              onClick={() => {
                setPartTab(p);
                setCefrFilter('All');
                setPromptIdx(0);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                partTab === p
                  ? 'bg-[#24473B] text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-[#616763] dark:text-slate-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <select
          value={cefrFilter}
          onChange={(e) => {
            setCefrFilter(e.target.value as 'All' | CefrLevel);
            setPromptIdx(0);
          }}
          className="glass-input px-3 py-1.5 rounded-xl text-xs"
          aria-label="Filter speaking CEFR"
        >
          <option value="All">All levels</option>
          {availableCefrs.map((lv) => (
            <option key={lv} value={lv}>
              CEFR {lv}
            </option>
          ))}
        </select>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-panel rounded-2xl p-6 space-y-3 bg-[#F5EFF7]/75 dark:bg-violet-950/25">
            <div className="flex items-center justify-between text-xs text-[#616763] dark:text-slate-300">
              <span className="font-mono font-medium text-[#5A3F69] dark:text-violet-300">
                {activeItem.cefr} · {activeItem.part} · {activeItem.topic}
              </span>
              <button
                onClick={() => setPromptIdx((i) => (i + 1) % Math.max(1, promptsForTab.length))}
                className="text-[#24473B] dark:text-emerald-400 font-medium hover:underline cursor-pointer"
              >
                Next ({Math.min(promptIdx + 1, promptsForTab.length)}/{promptsForTab.length})
              </button>
            </div>
            <p className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100 leading-snug">
              {activeItem.prompt}
            </p>
            {state.languageHint === 'en-bn' && (
              <p className="text-xs font-bangla text-[#5A3F69] dark:text-violet-200 pt-1">
                টিপস: {activeItem.tipBangla}
              </p>
            )}
          </div>

          <div className="glass-panel-strong rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={toggleRecording}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  recording
                    ? 'bg-[#B83A3A] text-white hover:bg-[#992C2C]'
                    : 'bg-[#24473B] text-white hover:bg-[#1B372E] dark:bg-emerald-500 dark:text-slate-950'
                }`}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {recording ? 'Stop recording' : 'Start voice capture'}
              </button>
              <span className="font-mono text-xs text-[#616763] dark:text-slate-400 tabular-nums">
                {String(Math.floor(seconds / 60)).padStart(2, '0')}:
                {String(seconds % 60).padStart(2, '0')}
              </span>
            </div>

            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={8}
              placeholder="Your spoken transcript appears here — or type your response manually to test AI feedback…"
              className="glass-input w-full resize-y rounded-xl p-3.5 text-sm leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11.5px] text-[#616763] dark:text-slate-400 inline-flex items-center gap-1">
                {recording ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                AI estimated band (transcript-based, not an official IELTS score)
              </span>
              <button
                onClick={handleEvaluate}
                disabled={loading || transcript.trim().length < 15}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] dark:bg-emerald-500 dark:text-slate-950 disabled:opacity-50 cursor-pointer"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Evaluate speaking
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FDF2F2] dark:bg-rose-950/50 border border-[#F2CCCC] dark:border-rose-800/60 text-xs text-[#9B2C2C] dark:text-rose-200">
              {error}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          {!result ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#616763] dark:text-slate-300">
              Complete a speaking turn to receive AI estimated Fluency, Lexical, Grammar, and Pronunciation feedback plus an examiner follow-up question.
            </div>
          ) : (
            <div className="glass-panel-strong rounded-2xl p-6 space-y-5">
              <div className="pb-4 border-b border-[var(--glass-border-subtle)]">
                <p className="text-xs text-[#616763] dark:text-slate-400">AI Estimated Speaking Band</p>
                <div className="font-editorial text-5xl text-[#1E2320] dark:text-slate-100 tabular-nums mt-0.5">
                  {result.overallBand.toFixed(1)}
                </div>
              </div>

              {state.languageHint === 'en-bn' && (
                <p className="text-sm font-bangla text-[#1D3B31] dark:text-emerald-200 bg-[#EDF4F0]/75 dark:bg-emerald-500/15 p-3.5 rounded-xl leading-relaxed">
                  {result.summaryBangla}
                </p>
              )}

              <div className="space-y-3">
                {[
                  { label: 'Fluency & Coherence', data: result.criteria.fluency, color: '#7B5B8A' },
                  { label: 'Lexical Resource', data: result.criteria.lexical, color: '#3B6D59' },
                  { label: 'Grammatical Range', data: result.criteria.grammar, color: '#A66E38' },
                  { label: 'Pronunciation (estimated)', data: result.criteria.pronunciation, color: '#4A749C' },
                ].map((c) => (
                  <div key={c.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1E2320] dark:text-slate-100">{c.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-[#1E2320] dark:text-slate-100">
                        {c.data.score.toFixed(1)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(c.data.score / 9) * 100}%`, backgroundColor: c.color }}
                      />
                    </div>
                    <p className="text-xs text-[#616763] dark:text-slate-400">{c.data.feedback}</p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[var(--glass-border-subtle)] space-y-2 text-xs">
                <p className="font-semibold text-[#1E2320] dark:text-slate-100">Examiner follow-up</p>
                <p className="text-[#3F4541] dark:text-slate-200">{result.followUpQuestion}</p>
              </div>

              <div className="pt-4 border-t border-[var(--glass-border-subtle)] space-y-2 text-xs">
                <p className="font-semibold text-[#1E2320] dark:text-slate-100">Band 8 sample response</p>
                <p className="text-[#3F4541] dark:text-slate-200 italic bg-white/60 dark:bg-white/[0.05] p-3 rounded-xl leading-relaxed">
                  “{result.sampleBand8Response}”
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
