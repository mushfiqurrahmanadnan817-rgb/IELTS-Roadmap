import { useState } from 'react';
import { CheckCircle2, Headphones, Volume2, XCircle } from 'lucide-react';
import { PRONUNCIATION_DRILLS } from '../data/englishEcosystem';
import { useStore } from '../context/StoreContext';
import type { ListeningAccent } from '../types/ielts';

const ACCENT_OPTIONS: Array<{ code: ListeningAccent; label: string }> = [
  { code: 'en-GB', label: 'British (UK)' },
  { code: 'en-US', label: 'American (US)' },
  { code: 'en-AU', label: 'Australian (AU)' },
];

export function PronunciationView() {
  const { state } = useStore();
  const [selectedId, setSelectedId] = useState(PRONUNCIATION_DRILLS[0].id);
  const [accent, setAccent] = useState<ListeningAccent>('en-GB');
  const [rate, setRate] = useState(0.95);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  const drill = PRONUNCIATION_DRILLS.find((d) => d.id === selectedId) || PRONUNCIATION_DRILLS[0];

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

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="border-b border-[#E8E4DC] pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C6660]">
              Pronunciation Studio
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#1E2421]">
              Speak Clearly <em className="font-normal italic text-[#24473B]">&amp; Naturally.</em>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#5C6660]">
              Train minimal pairs, academic word stress, silent letters, connected speech, and intonation
              across British, American, and Australian voices with Bengali phonetic coaching.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-lg border border-[#E8E4DC] bg-white p-1">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setAccent(opt.code)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    accent === opt.code
                      ? 'bg-[#24473B] text-white'
                      : 'text-[#5C6660] hover:text-[#1E2421]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs text-[#5C6660]">
              Speed
              <select
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="bg-transparent font-mono font-semibold text-[#1E2421] outline-none"
              >
                <option value={0.75}>0.75x</option>
                <option value={0.95}>1.0x</option>
                <option value={1.15}>1.15x</option>
              </select>
            </label>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Drill Selector List */}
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
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-[#24473B] bg-[#24473B] text-white'
                    : 'border-[#E8E4DC] bg-white text-[#1E2421] hover:border-[#24473B]/40'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
                  <span className={active ? 'text-[#CBE0D6]' : 'text-[#5C6660]'}>{d.category}</span>
                  <span className="font-mono">{d.cefr}</span>
                </div>
                <div className="mt-1 font-serif text-base font-semibold">{d.title}</div>
                <div className={`mt-0.5 font-mono text-xs ${active ? 'text-white/80' : 'text-[#5C6660]'}`}>
                  {d.focusSound}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Drill Detail */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E4DC] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#24473B]">
                  {drill.category} · {drill.cefr}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1E2421]">
                  {drill.title}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#5C6660]">
                <Headphones className="h-3.5 w-3.5" />
                {accent}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {drill.items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-lg font-semibold text-[#1E2421]">{item.target}</span>
                        {item.contrast && (
                          <span className="text-sm text-[#5C6660]">vs {item.contrast}</span>
                        )}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-[#24473B]">{item.ipa}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => speak(item.contrast ? `${item.target}. ${item.contrast}.` : item.target)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs font-medium text-[#1E2421] transition hover:border-[#24473B]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#24473B]" />
                        {speakingText === (item.contrast ? `${item.target}. ${item.contrast}.` : item.target)
                          ? 'Playing…'
                          : 'Word'}
                      </button>
                      <button
                        type="button"
                        onClick={() => speak(item.example)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#24473B] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#1B372D]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Sentence
                      </button>
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm italic text-[#313A35]">“{item.example}”</p>
                  {state.languageHint === 'en-bn' && (
                    <p className="mt-2 font-bangla text-sm leading-relaxed text-[#4E5A53]">
                      {item.tipBangla}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Ear Check Quiz */}
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-6">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6660]">
              Ear Check Quiz
            </h3>
            <p className="mt-2 text-base font-medium text-[#1E2421]">{drill.quiz.question}</p>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {drill.quiz.options.map((opt) => {
                const picked = quizAnswer === opt;
                const isRight = opt === drill.quiz.answer;
                let style = 'border-[#E8E4DC] bg-[#FAF9F6] text-[#1E2421] hover:border-[#24473B]';
                if (quizAnswer) {
                  if (isRight) style = 'border-[#24473B] bg-[#F1F5F2] text-[#24473B]';
                  else if (picked) style = 'border-[#C96B5E] bg-[#FDF1EF] text-[#9B3B2E]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setQuizAnswer(opt);
                      if (opt.length < 22) speak(opt);
                    }}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${style}`}
                  >
                    <span>{opt}</span>
                    {quizAnswer && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    {quizAnswer && picked && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
            {quizAnswer && (
              <p className="mt-4 rounded-xl border border-[#DCE5DF] bg-[#F1F5F2] p-3.5 font-bangla text-sm text-[#1E2421]">
                {drill.quiz.explanationBangla}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
