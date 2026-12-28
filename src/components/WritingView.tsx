import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Loader2, PenTool, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { WRITING_PROMPT_BANK, type WritingPromptItem } from '../data/massivePracticeBank';
import { evaluateWritingApi } from '../services/ai';
import type { CefrLevel, WritingEvaluation } from '../types/ielts';

const TASK_TABS: Array<WritingPromptItem['taskType']> = ['Task 2', 'Task 1', 'GT Task 1', 'CEFR'];

function BandGauge({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(1, score / 9));
  const r = 36;
  const halfCirc = Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 100 58" className="w-28 h-16">
        <path d="M 14 50 A 36 36 0 0 1 86 50" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="9" strokeLinecap="round" />
        <path
          d="M 14 50 A 36 36 0 0 1 86 50"
          fill="none"
          stroke={score >= 7.5 ? '#10B981' : score >= 6.5 ? '#38BDF8' : '#F59E0B'}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={halfCirc}
          strokeDashoffset={halfCirc * (1 - pct)}
        />
        <text x="50" y="48" textAnchor="middle" className="fill-current font-editorial text-[19px] font-semibold">
          {score.toFixed(1)}
        </text>
      </svg>
      <span className="text-[10.5px] font-mono text-[var(--text-muted)]">AI Score / 9</span>
    </div>
  );
}

export function WritingView() {
  const { state, addWritingSubmission } = useStore();
  const [taskTab, setTaskTab] = useState<WritingPromptItem['taskType']>('Task 2');
  const [cefrFilter, setCefrFilter] = useState<'All' | CefrLevel>('All');
  const [promptIdx, setPromptIdx] = useState(0);
  const [essay, setEssay] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportTab, setReportTab] = useState<'feedback' | 'response'>('feedback');
  const [openAccordion, setOpenAccordion] = useState<string>('ta');

  // Official Task Timers (Task 1 = 20 min, Task 2 = 40 min)
  const defaultSec = taskTab === 'Task 1' || taskTab === 'GT Task 1' ? 1200 : 2400;
  const [remainingSec, setRemainingSec] = useState(defaultSec);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    setRemainingSec(defaultSec);
    setTimerRunning(false);
  }, [defaultSec]);

  useEffect(() => {
    if (!timerRunning) return;
    const t = setInterval(() => {
      setRemainingSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [timerRunning]);

  const [result, setResult] = useState<WritingEvaluation | null>(
    state.writingSubmissions[0]?.evaluation ?? null
  );

  const promptsForTab = useMemo(() => {
    return WRITING_PROMPT_BANK.filter((p) => {
      if (p.taskType !== taskTab) return false;
      if (cefrFilter !== 'All' && p.cefr !== cefrFilter) return false;
      return true;
    });
  }, [taskTab, cefrFilter]);

  const activeItem = promptsForTab[promptIdx] || promptsForTab[0] || WRITING_PROMPT_BANK[0];
  const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;
  const minTarget = activeItem.taskType === 'Task 1' || activeItem.taskType === 'GT Task 1' ? 150 : 250;

  const handleEvaluate = async () => {
    setError(null);
    setLoading(true);
    try {
      const apiTaskType: 'Task 1' | 'Task 2' =
        activeItem.taskType === 'Task 1' || activeItem.taskType === 'GT Task 1' ? 'Task 1' : 'Task 2';
      const evaluation = await evaluateWritingApi({
        taskType: apiTaskType,
        prompt: `${activeItem.format} (${activeItem.cefr}) — ${activeItem.prompt}`,
        essay,
      });
      setResult(evaluation);
      setReportTab('feedback');
      addWritingSubmission({
        id: `ws-${Date.now()}`,
        taskType: apiTaskType,
        prompt: activeItem.prompt,
        essay,
        wordCount,
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        evaluation,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to evaluate essay right now.');
    } finally {
      setLoading(false);
    }
  };

  const availableCefrs = useMemo(() => {
    const set = new Set<CefrLevel>();
    WRITING_PROMPT_BANK.filter((p) => p.taskType === taskTab).forEach((p) => set.add(p.cefr));
    return Array.from(set);
  }, [taskTab]);

  const fmtTimer = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(remainingSec % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.8rem)] leading-[1.1] text-[var(--text-primary)]">
            AI Writing <span className="italic font-normal text-[#F59E0B]">Examiner.</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            {WRITING_PROMPT_BANK.length} prompts · Official 20m / 40m timers, 4-criteria expandable rubrics, Band 1–9 scale &amp; Bengali feedback.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 glass-control rounded-xl self-start overflow-x-auto max-w-full">
          {TASK_TABS.map((t) => (
            <button
              key={t}
              onClick={() => {
                setTaskTab(t);
                setCefrFilter('All');
                setPromptIdx(0);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                taskTab === t ? 'bg-[#D97706] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Top Score & 1-9 Band Scale Bar (Matching Reference Screenshot 5) */}
      {result && (
        <section className="glass-panel-strong rounded-2xl p-5 grid md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-3 flex justify-center">
            <BandGauge score={result.overallBand} />
          </div>
          <div className="md:col-span-9 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-primary)]">IELTS Writing Band Scale (Estimate)</span>
              <span className="font-mono text-[var(--text-muted)]">Next Focus: {result.nextFocus}</span>
            </div>
            <div className="relative h-3 rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500">
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-2 border-slate-900 shadow-md"
                style={{ left: `${((Math.max(1, Math.min(9, result.overallBand)) - 1) / 8) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[10.5px] font-mono text-[var(--text-muted)]">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Prompt Picker, Timer & Editor */}
        <div className="lg:col-span-6 space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {activeItem.cefr} · {activeItem.format} · {activeItem.topic}
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={cefrFilter}
                  onChange={(e) => {
                    setCefrFilter(e.target.value as 'All' | CefrLevel);
                    setPromptIdx(0);
                  }}
                  className="glass-input px-2 py-1 rounded-lg text-[11px]"
                >
                  <option value="All">All levels</option>
                  {availableCefrs.map((lv) => (
                    <option key={lv} value={lv}>
                      {lv}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setPromptIdx((i) => (i + 1) % Math.max(1, promptsForTab.length))}
                  className="text-xs font-medium text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Switch ({Math.min(promptIdx + 1, promptsForTab.length)}/{promptsForTab.length})
                </button>
              </div>
            </div>
            <p className="text-sm font-medium text-[var(--text-primary)] leading-relaxed">{activeItem.prompt}</p>
          </div>

          <div className="glass-panel-strong rounded-2xl p-5 space-y-3">
            {/* Timer Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--glass-border-subtle)] text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Clock className="w-3.5 h-3.5 text-amber-500" /> {fmtTimer}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setTimerRunning((v) => !v)}
                  className="px-2.5 py-1 rounded-lg glass-control cursor-pointer"
                >
                  {timerRunning ? 'Pause' : 'Start Timer'}
                </button>
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setRemainingSec(defaultSec);
                  }}
                  className="p-1.5 rounded-lg glass-control cursor-pointer"
                  aria-label="Reset timer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <textarea
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              rows={12}
              placeholder={`Write your ${activeItem.format} response here… (minimum ${minTarget} words)`}
              className="w-full resize-y bg-transparent text-[14.5px] leading-[1.7] text-[var(--text-primary)] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--glass-border-subtle)]">
              <span className={`text-xs font-mono tabular-nums ${wordCount >= minTarget ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {wordCount} words (min {minTarget})
              </span>
              <button
                onClick={handleEvaluate}
                disabled={loading || wordCount < 10}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Scoring essay…
                  </>
                ) : (
                  <>
                    <PenTool className="w-3.5 h-3.5" /> Evaluate with AI
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Right: Tabbed Response / Criteria Accordion Report (Matching Reference Screenshot 5) */}
        <div className="lg:col-span-6 space-y-4">
          {!result ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              Submit your essay to unlock expandable scoring criteria (Task Achievement, Coherence, Lexical Resource, Grammar), itemized error corrections, and a Band 8 rewrite.
            </div>
          ) : (
            <div className="glass-panel-strong rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setReportTab('feedback')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                    reportTab === 'feedback' ? 'bg-[#0284C7] text-white' : 'glass-control'
                  }`}
                >
                  AI Feedback
                </button>
                <button
                  onClick={() => setReportTab('response')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                    reportTab === 'response' ? 'bg-[#0284C7] text-white' : 'glass-control'
                  }`}
                >
                  User&apos;s Response
                </button>
              </div>

              {reportTab === 'response' ? (
                <div className="p-4 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap max-h-96 overflow-y-auto">
                  {essay || state.writingSubmissions[0]?.essay || 'No essay text captured.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {state.languageHint === 'en-bn' && (
                    <p className="text-xs font-bangla text-emerald-800 dark:text-emerald-200 bg-emerald-500/10 p-3.5 rounded-xl leading-relaxed">
                      {result.summaryBangla}
                    </p>
                  )}

                  {/* Expandable Criteria Accordions */}
                  <div className="space-y-2">
                    {[
                      { id: 'ta', label: result.criteria.taskAchievement.label, data: result.criteria.taskAchievement, color: '#F59E0B' },
                      { id: 'cc', label: 'Coherence and Cohesion', data: result.criteria.coherence, color: '#38BDF8' },
                      { id: 'lr', label: 'Lexical Resource', data: result.criteria.lexical, color: '#10B981' },
                      { id: 'gr', label: 'Grammatical Range and Accuracy', data: result.criteria.grammar, color: '#A78BFA' },
                    ].map((c) => {
                      const open = openAccordion === c.id;
                      return (
                        <div key={c.id} className="rounded-xl border border-[var(--glass-border-subtle)] overflow-hidden">
                          <button
                            onClick={() => setOpenAccordion(open ? '' : c.id)}
                            className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-[var(--text-primary)] bg-black/[0.02] dark:bg-white/[0.03] cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                              {c.label}
                            </span>
                            <span className="flex items-center gap-2 font-mono tabular-nums">
                              {c.data.score.toFixed(1)}
                              {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </span>
                          </button>
                          {open && (
                            <div className="px-4 py-3 text-xs text-[var(--text-secondary)] space-y-2 leading-relaxed">
                              <p>{c.data.feedback}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Errors & Corrections */}
                  {result.mistakes.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[var(--glass-border-subtle)]">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Errors &amp; Corrections ({result.mistakes.length})
                      </p>
                      {result.mistakes.map((m, i) => (
                        <div key={i} className="text-xs p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1">
                          <p className="text-rose-600 dark:text-rose-300 line-through">{m.original}</p>
                          <p className="text-emerald-700 dark:text-emerald-300 font-medium">{m.corrected}</p>
                          <p className="text-[var(--text-muted)]">{m.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Band 8 Rewrite */}
                  <div className="pt-2 border-t border-[var(--glass-border-subtle)] space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">Improved Band 8 Excerpt</p>
                    <p className="text-xs italic text-[var(--text-secondary)] bg-black/[0.03] dark:bg-white/[0.04] p-3 rounded-xl leading-relaxed">
                      “{result.improvedExcerpt}”
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
