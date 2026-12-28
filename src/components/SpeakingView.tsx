import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Loader2,
  MessageSquare,
  Mic,
  Square,
  Timer,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SPEAKING_PROMPT_BANK, type SpeakingPromptItem } from '../data/massivePracticeBank';
import {
  evaluateSpeakingApi,
  speakingFollowupApi,
  type SpeakingFollowupResult,
} from '../services/ai';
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
  const [waveTick, setWaveTick] = useState(0);
  const [prepMode, setPrepMode] = useState<'idle' | 'prep' | 'speak'>('idle');
  const [prepSec, setPrepSec] = useState(60);

  const [loading, setLoading] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followup, setFollowup] = useState<SpeakingFollowupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SpeakingEvaluation | null>(
    state.speakingSubmissions[0]?.evaluation ?? null
  );
  const recRef = useRef<SpeechRecInstance | null>(null);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => {
      setSeconds((s) => s + 1);
      setWaveTick((w) => w + 1);
    }, 200);
    return () => clearInterval(t);
  }, [recording]);

  useEffect(() => {
    if (prepMode !== 'prep') return;
    const t = setInterval(() => {
      setPrepSec((s) => {
        if (s <= 1) {
          setPrepMode('idle');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [prepMode]);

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
      setError('Live microphone transcription is not available in this browser. Type or paste your spoken answer below to evaluate.');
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
        activeItem.part === 'Part 2'
          ? 'Part 2'
          : activeItem.part === 'Part 3' || activeItem.part === 'Academic Discussion'
          ? 'Part 3'
          : 'Part 1';
      const elapsedSec = Math.max(15, Math.floor(seconds / 5));
      const ev = await evaluateSpeakingApi({
        part: apiPart,
        question: activeItem.prompt,
        transcript,
        durationSec: elapsedSec,
      });
      setResult(ev);
      addSpeakingSubmission({
        id: `sp-${Date.now()}`,
        part: apiPart,
        question: activeItem.prompt,
        transcript,
        durationSec: elapsedSec,
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        evaluation: ev,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to evaluate speaking response.');
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUp = async () => {
    if (!transcript.trim()) return;
    setFollowLoading(true);
    setError(null);
    try {
      const res = await speakingFollowupApi({
        part: activeItem.part,
        topic: activeItem.topic,
        lastQuestion: activeItem.prompt,
        userAnswer: transcript,
      });
      setFollowup(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to fetch examiner follow-up.');
    } finally {
      setFollowLoading(false);
    }
  };

  const displaySec = Math.floor(seconds / 5);

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.8rem)] leading-[1.1] text-[var(--text-primary)]">
            AI Speaking <span className="italic font-normal text-[#A78BFA]">Partner.</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            {SPEAKING_PROMPT_BANK.length} prompts across Parts 1–3 with examiner dialogue, live waveform capture, follow-ups &amp; 4-criteria feedback.
          </p>
        </div>

        <select
          value={cefrFilter}
          onChange={(e) => {
            setCefrFilter(e.target.value as 'All' | CefrLevel);
            setPromptIdx(0);
          }}
          className="glass-input px-3 py-1.5 rounded-xl text-xs self-start"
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

      <div className="flex items-center gap-1 p-1 glass-control rounded-xl overflow-x-auto max-w-full w-fit">
        {SPEAKING_TABS.map((p) => (
          <button
            key={p}
            onClick={() => {
              setPartTab(p);
              setCefrFilter('All');
              setPromptIdx(0);
              setFollowup(null);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
              partTab === p ? 'bg-[#7C3AED] text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Examiner Video-Style Card (Matching Reference Screenshot 6) */}
          <div className="relative overflow-hidden rounded-2xl border border-[var(--glass-border-subtle)] bg-slate-900 aspect-[16/9]">
            <img
              src="/src/assets/images/ielts_speaking_examiner_1798468744875.jpg"
              alt="IELTS Speaking Examiner seated in study room"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-mono text-white/90">
              <span>{activeItem.cefr} · {activeItem.part} · {activeItem.topic}</span>
              <span>{Math.min(promptIdx + 1, promptsForTab.length)}/{promptsForTab.length}</span>
            </div>
            <div className="absolute bottom-4 left-4 right-4 space-y-1.5">
              <p className="font-editorial text-xl sm:text-2xl text-white leading-snug text-balance">
                {activeItem.prompt}
              </p>
              {state.languageHint === 'en-bn' && (
                <p className="font-bangla text-xs text-sky-200">টিপস: {activeItem.tipBangla}</p>
              )}
            </div>
          </div>

          {/* Live Waveform & Record Control Bar (Matching Reference Screenshot 6) */}
          <div className="glass-panel-strong rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-4">
              <span className="font-mono text-sm font-semibold tabular-nums text-rose-500 shrink-0">
                {String(Math.floor(displaySec / 60)).padStart(2, '0')}:
                {String(displaySec % 60).padStart(2, '0')}
              </span>
              <div className="flex-1 flex items-center gap-0.5 h-10 overflow-hidden">
                {Array.from({ length: 42 }).map((_, i) => {
                  const h = recording
                    ? 20 + Math.abs(Math.sin((i + waveTick) * 0.5)) * 78
                    : 14 + (i % 4 === 0 ? 18 : 6);
                  return (
                    <div
                      key={i}
                      className="flex-1 rounded-full transition-all duration-150"
                      style={{
                        height: `${h}%`,
                        backgroundColor: recording ? '#F43F5E' : 'rgba(148,163,184,0.35)',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>{recording ? 'Answering •' : 'Ready'}</span>
                {partTab === 'Part 2' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPrepSec(60);
                      setPrepMode(prepMode === 'prep' ? 'idle' : 'prep');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg glass-control font-mono tabular-nums cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    {prepMode === 'prep' ? `Prep ${prepSec}s` : '1m Prep Timer'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                    recording
                      ? 'bg-rose-500 hover:bg-rose-600 text-white'
                      : 'bg-gradient-to-r from-rose-500 to-pink-500 hover:opacity-95 text-white'
                  }`}
                >
                  {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {recording ? 'Stop' : 'Speak'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPromptIdx((i) => (i + 1) % Math.max(1, promptsForTab.length));
                    setFollowup(null);
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2.5 rounded-full glass-control text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={5}
              placeholder="Your live transcript appears here — or type your response to test AI Examiner follow-up & band feedback…"
              className="glass-input w-full resize-y rounded-xl p-3.5 text-sm leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleFollowUp}
                disabled={followLoading || transcript.trim().length < 8}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl glass-control text-xs font-medium text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
              >
                {followLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5" />}
                Examiner Follow-Up
              </button>
              <button
                type="button"
                onClick={handleEvaluate}
                disabled={loading || transcript.trim().length < 15}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Evaluate Turn
              </button>
            </div>
          </div>

          {followup && (
            <div className="glass-panel rounded-2xl p-5 space-y-2 border border-violet-500/30">
              <p className="text-xs font-mono text-violet-500">Live Examiner Follow-Up</p>
              <p className="text-xs text-[var(--text-secondary)] italic">“{followup.examinerReaction}”</p>
              <p className="font-editorial text-lg text-[var(--text-primary)]">{followup.followUpQuestion}</p>
              <p className="text-xs font-bangla text-emerald-700 dark:text-emerald-300">{followup.tipBangla}</p>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Evaluation Report Panel */}
        <div className="lg:col-span-5">
          {!result ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              Record or type a speaking response to see Fluency, Lexical, Grammar &amp; Pronunciation estimated scores plus a Band 8 sample response.
            </div>
          ) : (
            <div className="glass-panel-strong rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[var(--glass-border-subtle)]">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">AI Estimated Speaking Band</p>
                  <div className="font-editorial text-5xl tabular-nums text-[var(--text-primary)] mt-0.5">
                    {result.overallBand.toFixed(1)}
                  </div>
                </div>
                <span className="text-[11px] text-[var(--text-muted)] text-right max-w-[140px]">
                  Transcript-based estimate for practice
                </span>
              </div>

              {state.languageHint === 'en-bn' && (
                <p className="text-xs font-bangla text-emerald-800 dark:text-emerald-200 bg-emerald-500/10 p-3.5 rounded-xl leading-relaxed">
                  {result.summaryBangla}
                </p>
              )}

              <div className="space-y-3">
                {[
                  { label: 'Fluency & Coherence', data: result.criteria.fluency, color: '#A78BFA' },
                  { label: 'Lexical Resource', data: result.criteria.lexical, color: '#10B981' },
                  { label: 'Grammatical Range', data: result.criteria.grammar, color: '#F59E0B' },
                  { label: 'Pronunciation (estimated)', data: result.criteria.pronunciation, color: '#38BDF8' },
                ].map((c) => (
                  <div key={c.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">{c.label}</span>
                      <span className="font-mono font-semibold tabular-nums">{c.data.score.toFixed(1)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${(c.data.score / 9) * 100}%`, backgroundColor: c.color }} />
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">{c.data.feedback}</p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[var(--glass-border-subtle)] space-y-2 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">Band 8 Sample Response</p>
                <p className="text-[var(--text-secondary)] italic bg-black/[0.03] dark:bg-white/[0.04] p-3 rounded-xl leading-relaxed">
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
