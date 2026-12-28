import { useMemo, useState } from 'react';
import { Loader2, PenTool } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { WRITING_PROMPT_BANK, type WritingPromptItem } from '../data/massivePracticeBank';
import { evaluateWritingApi } from '../services/ai';
import type { CefrLevel, WritingEvaluation } from '../types/ielts';

const TASK_TABS: Array<WritingPromptItem['taskType']> = ['Task 2', 'Task 1', 'GT Task 1', 'CEFR'];

export function WritingView() {
  const { state, addWritingSubmission } = useStore();
  const [taskTab, setTaskTab] = useState<WritingPromptItem['taskType']>('Task 2');
  const [cefrFilter, setCefrFilter] = useState<'All' | CefrLevel>('All');
  const [promptIdx, setPromptIdx] = useState(0);
  const [essay, setEssay] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320] dark:text-slate-100">
            Writing <span className="italic font-normal text-[#A66E38] dark:text-amber-400">Studio.</span>
          </h1>
          <p className="text-sm text-[#525854] dark:text-slate-300 mt-1.5">
            {WRITING_PROMPT_BANK.length} curated prompts across Academic Task 1 &amp; 2, GT Letters, and CEFR A1–C2 tasks.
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
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                taskTab === t
                  ? 'bg-[#24473B] text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-[#616763] dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Prompt Picker & Editor */}
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#616763] dark:text-slate-400">
                {activeItem.cefr} · {activeItem.format} · {activeItem.topic}
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={cefrFilter}
                  onChange={(e) => {
                    setCefrFilter(e.target.value as 'All' | CefrLevel);
                    setPromptIdx(0);
                  }}
                  className="glass-input px-2.5 py-1 rounded-lg text-[11px]"
                  aria-label="Filter prompt CEFR"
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
                  className="text-xs font-medium text-[#24473B] dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Switch ({Math.min(promptIdx + 1, promptsForTab.length)}/{promptsForTab.length})
                </button>
              </div>
            </div>
            <p className="text-sm font-medium text-[#1E2320] dark:text-slate-100 leading-relaxed">
              {activeItem.prompt}
            </p>
          </div>

          <div className="glass-panel-strong rounded-2xl p-5 space-y-3">
            <textarea
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              rows={13}
              placeholder={`Write your ${activeItem.format} response here… (target ${activeItem.targetWords} words)`}
              className="w-full resize-y bg-transparent text-[15px] leading-[1.7] text-[#1E2320] dark:text-slate-100 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--glass-border-subtle)]">
              <span className="text-xs text-[#616763] dark:text-slate-400 font-mono tabular-nums">
                {wordCount} words · Target {activeItem.targetWords}
              </span>
              <button
                onClick={handleEvaluate}
                disabled={loading || wordCount < 10}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] dark:bg-emerald-500 dark:text-slate-950 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Scoring essay…
                  </>
                ) : (
                  <>
                    <PenTool className="w-3.5 h-3.5" />
                    Evaluate with AI
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#616763] dark:text-slate-400">
            AI estimated band for practice guidance only — not an official IELTS examiner score.
          </p>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FDF2F2] dark:bg-rose-950/50 border border-[#F2CCCC] dark:border-rose-800/60 text-xs text-[#9B2C2C] dark:text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Right: Evaluation Report */}
        <div className="lg:col-span-5 space-y-4">
          {!result ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#616763] dark:text-slate-300">
              Submit a draft to see your AI estimated 4-criteria band breakdown, mistakes, and improved Band 8 excerpt.
            </div>
          ) : (
            <div className="glass-panel-strong rounded-2xl p-6 space-y-5">
              <div className="flex items-end justify-between pb-4 border-b border-[var(--glass-border-subtle)]">
                <div>
                  <p className="text-xs text-[#616763] dark:text-slate-400">AI Estimated Band</p>
                  <div className="font-editorial text-5xl text-[#1E2320] dark:text-slate-100 tabular-nums mt-0.5">
                    {result.overallBand.toFixed(1)}
                  </div>
                </div>
                <div className="text-right max-w-[180px]">
                  <p className="text-[11px] text-[#616763] dark:text-slate-400">Next Focus</p>
                  <p className="text-xs font-medium text-[#24473B] dark:text-emerald-400 mt-0.5">
                    {result.nextFocus}
                  </p>
                </div>
              </div>

              {state.languageHint === 'en-bn' && (
                <p className="text-sm font-bangla text-[#1D3B31] dark:text-emerald-200 bg-[#EDF4F0]/75 dark:bg-emerald-500/15 p-3.5 rounded-xl leading-relaxed">
                  {result.summaryBangla}
                </p>
              )}

              <div className="space-y-3.5">
                {[
                  { label: result.criteria.taskAchievement.label, data: result.criteria.taskAchievement, color: '#A66E38' },
                  { label: 'Coherence & Cohesion', data: result.criteria.coherence, color: '#4A749C' },
                  { label: 'Lexical Resource', data: result.criteria.lexical, color: '#3B6D59' },
                  { label: 'Grammatical Range', data: result.criteria.grammar, color: '#7B5B8A' },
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

              <div className="pt-4 border-t border-[var(--glass-border-subtle)] space-y-2">
                <p className="text-xs font-semibold text-[#1E2320] dark:text-slate-100">
                  Improved Band 8 excerpt
                </p>
                <p className="text-xs text-[#3F4541] dark:text-slate-200 italic bg-white/60 dark:bg-white/[0.05] p-3 rounded-xl leading-relaxed">
                  “{result.improvedExcerpt}”
                </p>
              </div>

              {result.mistakes.length > 0 && (
                <div className="pt-4 border-t border-[var(--glass-border-subtle)] space-y-2.5">
                  <p className="text-xs font-semibold text-[#1E2320] dark:text-slate-100">
                    Logged to Mistakes &amp; Repairs ({result.mistakes.length})
                  </p>
                  {result.mistakes.map((m, i) => (
                    <div
                      key={i}
                      className="text-xs p-3 rounded-xl bg-white/55 dark:bg-white/[0.04] border border-[var(--glass-border-subtle)] space-y-1"
                    >
                      <p className="text-[#8E2A2A] dark:text-rose-300 line-through">{m.original}</p>
                      <p className="text-[#1D3B31] dark:text-emerald-300 font-medium">{m.corrected}</p>
                      <p className="text-[#616763] dark:text-slate-400">{m.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
