import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mic,
  Play,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { PRONUNCIATION_DRILLS } from '../data/englishEcosystem';
import { useStore } from '../context/StoreContext';
import { coachPronunciationApi, type PronunciationCoachResult } from '../services/ai';
import type { ListeningAccent } from '../types/ielts';

const ACCENT_OPTIONS: Array<{ code: ListeningAccent; label: string }> = [
  { code: 'en-GB', label: 'British (UK)' },
  { code: 'en-US', label: 'American (US)' },
  { code: 'en-AU', label: 'Australian (AU)' },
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

function ScoreRing({ label, value, color }: { label: string; value: number; color: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col items-center gap-2">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90">
          <circle cx="42" cy="42" r={r} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="7" />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - clamped / 100)}
          />
        </svg>
        <span className="absolute font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]">
          {clamped}
        </span>
      </div>
      <span className="text-xs text-[var(--text-secondary)]">{label}</span>
    </div>
  );
}

export function PronunciationView() {
  const { state } = useStore();
  const [selectedId, setSelectedId] = useState(PRONUNCIATION_DRILLS[0].id);
  const [accent, setAccent] = useState<ListeningAccent>('en-GB');
  const [rate, setRate] = useState(0.95);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  // AI Pronunciation Coach State
  const [targetSentence, setTargetSentence] = useState(PRONUNCIATION_DRILLS[0].items[0].example);
  const [spokenText, setSpokenText] = useState('');
  const [recording, setRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [coachErr, setCoachErr] = useState<string | null>(null);
  const [coachRes, setCoachRes] = useState<PronunciationCoachResult | null>(null);
  const [waveTick, setWaveTick] = useState(0);
  const recRef = useRef<SpeechRecInstance | null>(null);

  const drill = PRONUNCIATION_DRILLS.find((d) => d.id === selectedId) || PRONUNCIATION_DRILLS[0];

  useEffect(() => {
    if (!recording && !speakingText) return;
    const t = setInterval(() => setWaveTick((n) => n + 1), 160);
    return () => clearInterval(t);
  }, [recording, speakingText]);

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = accent;
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase()));
    if (matched) utter.voice = matched;
    setSpeakingText(text);
    utter.onend = () => setSpeakingText(null);
    utter.onerror = () => setSpeakingText(null);
    window.speechSynthesis.speak(utter);
  };

  const toggleRecord = () => {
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
      setCoachErr('Microphone speech recognition is not supported in this browser. Type what you said below to get instant IPA & word diagnostics.');
      return;
    }
    setCoachErr(null);
    const rec = new RecCtor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = accent;
    rec.onresult = (event) => {
      let full = '';
      for (let i = 0; i < event.results.length; i += 1) {
        full += event.results[i][0].transcript + ' ';
      }
      setSpokenText(full.trim());
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);
    recRef.current = rec;
    setSpokenText('');
    setRecording(true);
    rec.start();
  };

  const handleAnalyze = async () => {
    setCoachErr(null);
    setAnalyzing(true);
    try {
      const res = await coachPronunciationApi({
        targetSentence,
        spokenTranscript: spokenText,
        accent,
      });
      setCoachRes(res);
    } catch (e) {
      setCoachErr(e instanceof Error ? e.message : 'Unable to analyze pronunciation.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.8rem)] leading-[1.1] text-[var(--text-primary)]">
            AI Pronunciation <span className="italic font-normal text-[#0284C7] dark:text-sky-400">Coach.</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-2xl">
            Record any sentence for Accuracy, Fluency, Completeness &amp; Clarity rings, word-level IPA diagnostics, waveform playback, and Bengali phonetic tips.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex p-1 glass-control rounded-xl text-xs">
            {ACCENT_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setAccent(opt.code)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer ${
                  accent === opt.code ? 'bg-[#0284C7] text-white font-medium' : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.code.replace('en-', '')}
              </button>
            ))}
          </div>
          <select
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="glass-input px-2.5 py-1.5 rounded-xl text-xs font-mono"
            aria-label="Playback speed"
          >
            <option value={0.75}>0.75x</option>
            <option value={0.95}>1.0x</option>
            <option value={1.15}>1.15x</option>
          </select>
        </div>
      </header>

      {/* 4 Circular Score Rings (Spelly-inspired) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <ScoreRing label="Accuracy" value={coachRes?.accuracy ?? 0} color="#10B981" />
        <ScoreRing label="Fluency" value={coachRes?.fluency ?? 0} color="#A78BFA" />
        <ScoreRing label="Completeness" value={coachRes?.completeness ?? 0} color="#38BDF8" />
        <ScoreRing label="Clarity" value={coachRes?.clarity ?? 0} color="#6366F1" />
      </section>

      {/* Live Pronunciation Analysis & Waveform Studio */}
      <section className="glass-panel-strong rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Pronunciation Analysis Studio</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleRecord}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                recording ? 'bg-rose-600 text-white' : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white'
              }`}
            >
              {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {recording ? 'Stop Recording' : 'Record Voice'}
            </button>
            <button
              onClick={() => speak(targetSentence)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Play Synthetic
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-[var(--text-muted)]">Target sentence</label>
            <input
              type="text"
              value={targetSentence}
              onChange={(e) => setTargetSentence(e.target.value)}
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-[var(--text-muted)]">Your spoken transcript</label>
            <input
              type="text"
              value={spokenText}
              onChange={(e) => setSpokenText(e.target.value)}
              placeholder="Record or type what you pronounced…"
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>
        </div>

        {/* Waveform Timeline */}
        <div className="rounded-xl bg-slate-900/5 dark:bg-slate-950/70 border border-[var(--glass-border-subtle)] p-4">
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] mb-2">
            <span>Waveform &amp; Phone Alignment</span>
            <span>{recording ? 'Capturing mic…' : speakingText ? 'Playing native voice…' : 'Ready'}</span>
          </div>
          <div className="flex items-center gap-1 h-16">
            {Array.from({ length: 48 }).map((_, i) => {
              const active = recording || Boolean(speakingText);
              const h = active
                ? 18 + Math.abs(Math.sin((i + waveTick) * 0.45)) * 78
                : 12 + Math.abs(Math.sin(i * 0.4)) * 34;
              return (
                <div
                  key={i}
                  className="flex-1 rounded-full transition-all duration-150"
                  style={{
                    height: `${h}%`,
                    backgroundColor: active
                      ? i % 3 === 0
                        ? '#A855F7'
                        : '#38BDF8'
                      : 'rgba(148, 163, 184, 0.35)',
                  }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-[var(--text-muted)]">
            AI feedback compares your spoken transcript against target phonology (estimate for practice).
          </span>
          <button
            onClick={handleAnalyze}
            disabled={analyzing || !spokenText.trim()}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
          >
            {analyzing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Analyze Pronunciation
          </button>
        </div>

        {coachErr && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
            {coachErr}
          </div>
        )}

        {coachRes && (
          <div className="space-y-4 pt-3 border-t border-[var(--glass-border-subtle)]">
            <div className="flex flex-wrap gap-2">
              {(coachRes.words || []).map((w, i) => {
                const cls =
                  w.status === 'correct'
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : w.status === 'close'
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    : 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30';
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => speak(w.word)}
                    title={w.tip || w.ipa}
                    className={`px-3 py-1.5 rounded-lg border text-xs flex flex-col items-center cursor-pointer ${cls}`}
                  >
                    <span className="font-semibold">{w.word}</span>
                    <span className="font-mono text-[10px] opacity-80">/{w.ipa}/</span>
                  </button>
                );
              })}
            </div>
            <div className="grid md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                <strong className="text-[var(--text-primary)]">Stress Focus:</strong>{' '}
                <span className="text-[var(--text-secondary)]">{coachRes.stressTip}</span>
              </div>
              <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                <strong className="text-[var(--text-primary)]">Intonation:</strong>{' '}
                <span className="text-[var(--text-secondary)]">{coachRes.intonationTip}</span>
              </div>
            </div>
            <p className="p-3.5 rounded-xl bg-emerald-500/10 font-bangla text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed">
              {coachRes.summaryBangla}
            </p>
          </div>
        )}
      </section>

      {/* Curated Minimal Pairs & Phonetic Drills */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-2.5">
          {PRONUNCIATION_DRILLS.map((d) => {
            const active = d.id === selectedId;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelectedId(d.id);
                  setQuizAnswer(null);
                  setTargetSentence(d.items[0].example);
                }}
                className={`w-full rounded-xl p-4 text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#0284C7] text-white'
                    : 'glass-panel text-[var(--text-primary)] hover:border-sky-400/50'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono opacity-80">
                  <span>{d.category}</span>
                  <span>{d.cefr}</span>
                </div>
                <div className="mt-1 font-editorial text-base">{d.title}</div>
                <div className="mt-0.5 font-mono text-xs opacity-75">{d.focusSound}</div>
              </button>
            );
          })}
        </div>

        <div className="space-y-5 lg:col-span-2">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-editorial text-2xl text-[var(--text-primary)]">{drill.title}</h3>
            {drill.items.map((item, idx) => (
              <div key={idx} className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] p-4 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-base font-semibold text-[var(--text-primary)]">{item.target}</span>
                    {item.contrast && <span className="text-sm text-[var(--text-muted)] ml-2">vs {item.contrast}</span>}
                    <div className="font-mono text-xs text-[#0284C7] dark:text-sky-400">{item.ipa}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTargetSentence(item.example)}
                      className="px-3 py-1 rounded-lg glass-control text-xs cursor-pointer"
                    >
                      Practice in Coach
                    </button>
                    <button
                      type="button"
                      onClick={() => speak(item.example)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#0284C7] text-white text-xs cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Play
                    </button>
                  </div>
                </div>
                <p className="text-xs italic text-[var(--text-secondary)]">“{item.example}”</p>
                {state.languageHint === 'en-bn' && (
                  <p className="font-bangla text-xs text-emerald-700 dark:text-emerald-300">{item.tipBangla}</p>
                )}
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <p className="text-xs font-mono text-[var(--text-muted)]">Ear Check Quiz</p>
            <p className="text-sm font-medium text-[var(--text-primary)]">{drill.quiz.question}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {drill.quiz.options.map((opt) => {
                const picked = quizAnswer === opt;
                const isRight = opt === drill.quiz.answer;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setQuizAnswer(opt);
                      if (opt.length < 22) speak(opt);
                    }}
                    className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-left text-xs font-medium cursor-pointer ${
                      quizAnswer
                        ? isRight
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : picked
                          ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : 'glass-control opacity-60'
                        : 'glass-control text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{opt}</span>
                    {quizAnswer && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    {quizAnswer && picked && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
            {quizAnswer && (
              <p className="rounded-xl bg-emerald-500/10 p-3 font-bangla text-xs text-emerald-800 dark:text-emerald-200">
                {drill.quiz.explanationBangla}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
