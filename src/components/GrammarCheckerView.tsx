import { useState } from 'react';
import { BookOpen, CheckCircle2, Loader2, SpellCheck, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { checkGrammarApi } from '../services/ai';
import type { GrammarDiagnosticIssue } from '../types/ielts';

export function GrammarCheckerView() {
  const { state, addMistakes, setRoute } = useStore();
  const [text, setText] = useState(
    'Although the government spend a lot of money on roads, but traffic congestion still remain a serious problem in big city.'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<{
    correctedText: string;
    summaryBangla: string;
    issues: GrammarDiagnosticIssue[];
  } | null>(null);

  const handleCheck = async () => {
    setError(null);
    setQuizAnswers({});
    setLoading(true);
    try {
      const res = await checkGrammarApi({ text });
      setResult(res);
      if (res.issues.length > 0) {
        addMistakes(
          res.issues.map((item) => ({
            module: 'grammar',
            source: 'Grammar Checker',
            original: item.original,
            corrected: item.corrected,
            type: item.category ? `${item.category} · ${item.type}` : item.type,
            explanation: item.ruleName ? `${item.ruleName}: ${item.explanation}` : item.explanation,
            explanationBangla: item.explanationBangla,
          }))
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to check grammar right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E8E4DC] flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320]">
            Grammar <span className="italic font-normal text-[#24473B]">Diagnostic.</span>
          </h1>
          <p className="text-sm text-[#525854] mt-1.5">
            Instant rule-level diagnostics across Tenses, Sentence Structure, Voice &amp; Speech,
            Parts of Speech, and Advanced Grammar—with Bengali explanations and practice drills.
          </p>
        </div>
        <button
          onClick={() => setRoute('mistakes')}
          className="px-3.5 py-2 rounded-lg border border-[#DDD8CE] bg-white text-xs font-medium text-[#1E2320] hover:bg-[#F4F1EA] cursor-pointer whitespace-nowrap"
        >
          View Weakness Report →
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E8E4DC] rounded-xl p-5 space-y-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            placeholder="Paste an IELTS sentence or paragraph to check…"
            className="w-full resize-y bg-transparent text-[15px] leading-relaxed text-[#1E2320] focus:outline-none"
          />
          <div className="flex items-center justify-between pt-3 border-t border-[#EFECE5] gap-2">
            <span className="text-[11px] text-[#7C827D] tabular-nums">
              {text.trim().split(/\s+/).filter(Boolean).length} words
            </span>
            <button
              onClick={handleCheck}
              disabled={loading || text.trim().length < 5}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <SpellCheck className="w-3.5 h-3.5" />}
              {loading ? 'Analyzing…' : 'Check grammar'}
            </button>
          </div>
          {error && <p className="text-xs text-[#A63A3A]">{error}</p>}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {!result ? (
            <div className="bg-white border border-[#E8E4DC] rounded-xl p-8 text-center text-sm text-[#616763]">
              Click “Check grammar” to see a Band 8 rewrite, exact grammar rules, Bengali explanations,
              extra examples, and a quick targeted drill for each error.
            </div>
          ) : (
            <div className="bg-white border border-[#E8E4DC] rounded-xl p-6 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#24473B]">
                  Corrected Band 8 Version
                </p>
                <p className="text-[15.5px] leading-relaxed text-[#1D3B31] bg-[#EDF4F0]/75 p-4 rounded-xl border border-[#DCE5DF]">
                  {result.correctedText}
                </p>
              </div>
              {state.languageHint === 'en-bn' && (
                <p className="font-bangla text-sm text-[#3F4541] leading-relaxed">
                  {result.summaryBangla}
                </p>
              )}

              <div className="space-y-4 pt-4 border-t border-[#EFECE5]">
                <p className="text-xs font-semibold text-[#1E2320]">
                  Diagnosed Issues ({result.issues.length}) — logged automatically to Mistakes &amp; Repairs
                </p>

                {result.issues.map((issue, idx) => {
                  const chosen = quizAnswers[idx];
                  const quiz = issue.practiceQuiz;
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#FAF9F6] border border-[#EAE6DD] text-xs space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#24473B]">
                          {issue.category || 'Grammar'} · {issue.ruleName || issue.type}
                        </span>
                        <span className="text-[11px] text-[#7C827D]">{issue.type}</span>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-2.5 text-sm">
                        <div className="rounded-lg bg-[#FDF3F2] border border-[#F0D1CE] px-3 py-2 text-[#8E2A2A]">
                          <div className="text-[10px] uppercase tracking-wider opacity-75">Incorrect</div>
                          <span className="line-through">{issue.original}</span>
                        </div>
                        <div className="rounded-lg bg-[#EDF4F0] border border-[#CBE0D6] px-3 py-2 text-[#1D3B31]">
                          <div className="text-[10px] uppercase tracking-wider opacity-75">Corrected</div>
                          <span className="font-medium">{issue.corrected}</span>
                        </div>
                      </div>

                      <p className="text-[#4B514D] leading-relaxed">{issue.explanation}</p>
                      {state.languageHint === 'en-bn' && (
                        <p className="font-bangla text-[#24473B] text-[13px] leading-relaxed">
                          {issue.explanationBangla}
                        </p>
                      )}

                      {issue.extraExamples && issue.extraExamples.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-[#E8E4DC]">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6660]">
                            <BookOpen className="w-3 h-3" /> Extra Examples
                          </div>
                          {issue.extraExamples.map((ex, exIdx) => (
                            <div key={exIdx} className="pl-3 border-l-2 border-[#24473B]/30 space-y-0.5">
                              <p className="text-[#1E2320]">{ex.en}</p>
                              {state.languageHint === 'en-bn' && (
                                <p className="font-bangla text-[#5C6660]">{ex.bn}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {quiz && quiz.options && quiz.options.length > 0 && (
                        <div className="pt-2.5 border-t border-[#E8E4DC] space-y-2">
                          <p className="font-semibold text-[#1E2320]">Quick Drill: {quiz.question}</p>
                          <div className="grid gap-1.5 sm:grid-cols-3">
                            {quiz.options.map((opt) => {
                              const picked = chosen === opt;
                              const isRight = opt.trim().toLowerCase() === quiz.answer.trim().toLowerCase();
                              let style = 'border-[#DDD8CE] bg-white text-[#1E2320] hover:border-[#24473B]';
                              if (chosen) {
                                if (isRight) style = 'border-[#24473B] bg-[#EDF4F0] text-[#1D3B31]';
                                else if (picked) style = 'border-[#C96B5E] bg-[#FDF1EF] text-[#8E2A2A]';
                              }
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setQuizAnswers((prev) => ({ ...prev, [idx]: opt }))}
                                  className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-left text-xs transition cursor-pointer ${style}`}
                                >
                                  <span>{opt}</span>
                                  {chosen && isRight && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                                  {chosen && picked && !isRight && <XCircle className="w-3.5 h-3.5 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
