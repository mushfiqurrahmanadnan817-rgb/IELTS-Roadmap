import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { CEFR_ORDER, EXTENDED_LISTENING_SETS, EXTENDED_READING_SETS } from '../data/englishEcosystem';
import { GRAMMAR_TOPICS, LISTENING_SETS, READING_SETS } from '../data/content';
import { FULL_GRAMMAR_BANK } from '../data/grammarBank';
import {
  MASSIVE_LISTENING_SETS,
  MASSIVE_READING_SETS,
  SPEAKING_PROMPT_BANK,
  WRITING_PROMPT_BANK,
} from '../data/massivePracticeBank';
import { VISUAL_VOCAB_BANK } from '../data/visualVocabBank';
import {
  deleteQuestionBankItemAdmin,
  saveQuestionBankBatchAdmin,
  saveQuestionBankItemAdmin,
  seedQuestionBankAndModelsAdmin,
} from '../lib/firestoreStore';
import { generateQuestionBatchApi } from '../services/ai';
import type {
  CefrLevel,
  DifficultyLevel,
  ListeningAccent,
  PracticeQuestion,
  QuestionBankItem,
} from '../types/ielts';

interface Props {
  items: QuestionBankItem[];
  onChanged: () => Promise<void>;
  onFlash: (msg: string) => void;
  onError: (msg: string) => void;
}

const QUESTION_TYPES: PracticeQuestion['type'][] = [
  'Multiple Choice',
  'True / False / Not Given',
  'Yes / No / Not Given',
  'Matching Headings',
  'Matching Information',
  'Sentence Completion',
  'Summary Completion',
  'Note Completion',
  'Short Answer',
];

const TRACKS = ['IELTS Academic', 'IELTS General Training', 'CEFR General English'];

const TARGET_PER_MODULE_PER_LEVEL = 1000; // Long-term target across 7 CEFR levels

interface QcFlags {
  duplicate: boolean;
  missingAnswer: boolean;
  invalidOption: boolean;
  missingBangla: boolean;
}

function inspectItemQc(item: QuestionBankItem, existingTitles: Set<string>): QcFlags {
  const titleKey = (item.title || '').trim().toLowerCase();
  const ans = (item.answer || '').trim();
  const invalidOption =
    Array.isArray(item.options) &&
    item.options.length > 0 &&
    !item.options.some((o) => o.trim().toLowerCase() === ans.toLowerCase());
  return {
    duplicate: Boolean(titleKey) && existingTitles.has(titleKey),
    missingAnswer: !ans,
    invalidOption,
    missingBangla: !(item.explanationBangla || '').trim(),
  };
}

export function AdminQuestionBankTab({ items, onChanged, onFlash, onError }: Props) {
  // Manual creation state
  const [module, setModule] = useState<QuestionBankItem['module']>('reading');
  const [title, setTitle] = useState('');
  const [cefr, setCefr] = useState<CefrLevel>('B2+');
  const [topic, setTopic] = useState('Environment');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('IELTS Level');
  const [questionType, setQuestionType] = useState<PracticeQuestion['type']>('True / False / Not Given');
  const [durationMin, setDurationMin] = useState(8);
  const [passageOrTranscript, setPassageOrTranscript] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [accent, setAccent] = useState<ListeningAccent>('en-GB');
  const [prompt, setPrompt] = useState('');
  const [optionsText, setOptionsText] = useState('TRUE|FALSE|NOT GIVEN');
  const [answer, setAnswer] = useState('FALSE');
  const [explanation, setExplanation] = useState('');
  const [explanationBangla, setExplanationBangla] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // AI Batch Generator & QC Queue state
  const [genModule, setGenModule] = useState<QuestionBankItem['module']>('reading');
  const [genCefr, setGenCefr] = useState<CefrLevel>('B2+');
  const [genTrack, setGenTrack] = useState(TRACKS[0]);
  const [genTopic, setGenTopic] = useState('Climate & Cities');
  const [genType, setGenType] = useState<PracticeQuestion['type']>('Multiple Choice');
  const [genCount, setGenCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [qcQueue, setQcQueue] = useState<QuestionBankItem[]>([]);
  const [approvingBatch, setApprovingBatch] = useState(false);

  // Bulk JSON Import state
  const [jsonText, setJsonText] = useState('');
  const [importing, setImporting] = useState(false);

  const existingTitleSet = useMemo(() => {
    const s = new Set<string>();
    items.forEach((i) => s.add(i.title.trim().toLowerCase()));
    return s;
  }, [items]);

  const duplicateFound = useMemo(() => {
    const t = title.trim().toLowerCase();
    return Boolean(t) && existingTitleSet.has(t);
  }, [title, existingTitleSet]);

  // Honest LIVE counts (curated bundled banks + Firestore questionBank — zero fake counters)
  const liveTotals = useMemo(() => {
    const dedupReading = new Map<string, number>();
    [...MASSIVE_READING_SETS, ...EXTENDED_READING_SETS, ...READING_SETS].forEach((r) =>
      dedupReading.set(r.id, r.questions.length)
    );
    const dedupListening = new Map<string, number>();
    [...MASSIVE_LISTENING_SETS, ...EXTENDED_LISTENING_SETS, ...LISTENING_SETS].forEach((l) =>
      dedupListening.set(l.id, l.questions.length)
    );
    const dedupGrammar = new Map<string, number>();
    [...FULL_GRAMMAR_BANK, ...GRAMMAR_TOPICS].forEach((g) => dedupGrammar.set(g.id, g.quiz.length));

    const cloudByMod: Record<string, number> = {};
    items.forEach((i) => {
      cloudByMod[i.module] = (cloudByMod[i.module] || 0) + 1;
    });

    const readCuratedQs = Array.from(dedupReading.values()).reduce((a, b) => a + b, 0);
    const listenCuratedQs = Array.from(dedupListening.values()).reduce((a, b) => a + b, 0);
    const grammarCuratedQs = Array.from(dedupGrammar.values()).reduce((a, b) => a + b, 0);

    return [
      {
        label: 'Reading',
        activities: dedupReading.size,
        questions: readCuratedQs + (cloudByMod.reading || 0),
        cloudCount: cloudByMod.reading || 0,
        targetQs: TARGET_PER_MODULE_PER_LEVEL * 7,
      },
      {
        label: 'Listening',
        activities: dedupListening.size,
        questions: listenCuratedQs + (cloudByMod.listening || 0),
        cloudCount: cloudByMod.listening || 0,
        targetQs: TARGET_PER_MODULE_PER_LEVEL * 7,
      },
      {
        label: 'Writing',
        activities: WRITING_PROMPT_BANK.length,
        questions: WRITING_PROMPT_BANK.length + (cloudByMod.writing || 0),
        cloudCount: cloudByMod.writing || 0,
        targetQs: 500 * 7,
      },
      {
        label: 'Speaking',
        activities: SPEAKING_PROMPT_BANK.length,
        questions: SPEAKING_PROMPT_BANK.length + (cloudByMod.speaking || 0),
        cloudCount: cloudByMod.speaking || 0,
        targetQs: 500 * 7,
      },
      {
        label: 'Grammar',
        activities: dedupGrammar.size,
        questions: grammarCuratedQs + (cloudByMod.grammar || 0),
        cloudCount: cloudByMod.grammar || 0,
        targetQs: TARGET_PER_MODULE_PER_LEVEL * 7,
      },
      {
        label: 'Vocabulary',
        activities: VISUAL_VOCAB_BANK.length,
        questions: VISUAL_VOCAB_BANK.length + (cloudByMod.vocabulary || 0),
        cloudCount: cloudByMod.vocabulary || 0,
        targetQs: TARGET_PER_MODULE_PER_LEVEL * 7,
      },
    ];
  }, [items]);

  const cefrCounts = useMemo(() => {
    const map: Record<string, number> = {};
    CEFR_ORDER.forEach((lv) => {
      map[lv] = 0;
    });
    items.forEach((i) => {
      map[i.cefr] = (map[i.cefr] || 0) + 1;
    });
    return map;
  }, [items]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedQuestionBankAndModelsAdmin();
      await onChanged();
      onFlash('Starter Question Bank items and Model Answers seeded to Firestore.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to seed starter items.');
    } finally {
      setSeeding(false);
    }
  };

  const handleGenerateBatch = async () => {
    setGenerating(true);
    try {
      const res = await generateQuestionBatchApi({
        module: genModule,
        cefr: genCefr,
        track: genTrack,
        topic: genTopic,
        questionType: genType,
        count: genCount,
      });
      setQcQueue(res.items || []);
      onFlash(`Generated ${res.items?.length || 0} draft items for QC review.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Batch generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleApproveQueue = async (publishNow: boolean) => {
    if (qcQueue.length === 0) return;
    const valid = qcQueue.filter((q) => {
      const flags = inspectItemQc(q, existingTitleSet);
      return !flags.missingAnswer && !flags.duplicate;
    });
    if (valid.length === 0) {
      onError('No valid non-duplicate items to save. Review QC flags first.');
      return;
    }
    setApprovingBatch(true);
    try {
      const written = await saveQuestionBankBatchAdmin(
        valid.map((q) => ({ ...q, published: publishNow }))
      );
      setQcQueue([]);
      await onChanged();
      onFlash(
        `Saved ${written} ${publishNow ? 'published' : 'draft'} items to Firestore Question Bank.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Batch save failed.');
    } finally {
      setApprovingBatch(false);
    }
  };

  const handleBulkImport = async () => {
    setImporting(true);
    try {
      const parsed = JSON.parse(jsonText) as unknown;
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Paste a valid non-empty JSON array of question objects.');
      }
      const normalized: QuestionBankItem[] = parsed
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((raw, idx) => ({
          id: String(raw.id || `imp_${Date.now()}_${idx + 1}`),
          module: (['reading', 'listening', 'writing', 'speaking', 'grammar', 'vocabulary'].includes(
            String(raw.module)
          )
            ? raw.module
            : 'reading') as QuestionBankItem['module'],
          title: String(raw.title || `Imported Question ${idx + 1}`),
          cefr: (CEFR_ORDER.includes(String(raw.cefr) as CefrLevel)
            ? raw.cefr
            : 'B2') as CefrLevel,
          topic: String(raw.topic || 'General'),
          difficulty: (['Beginner', 'Intermediate', 'IELTS Level'].includes(String(raw.difficulty))
            ? raw.difficulty
            : 'Intermediate') as DifficultyLevel,
          questionType: (raw.questionType || 'Multiple Choice') as PracticeQuestion['type'],
          durationMin: Math.max(2, Number(raw.durationMin) || 6),
          passage: raw.passage ? String(raw.passage) : undefined,
          transcript: raw.transcript ? String(raw.transcript) : undefined,
          audioUrl: raw.audioUrl ? String(raw.audioUrl) : undefined,
          accent:
            raw.accent === 'en-GB' || raw.accent === 'en-US' || raw.accent === 'en-AU'
              ? (raw.accent as ListeningAccent)
              : undefined,
          prompt: String(raw.prompt || ''),
          options: Array.isArray(raw.options) ? raw.options.map(String) : undefined,
          answer: String(raw.answer || ''),
          explanation: String(raw.explanation || 'Review the matching clue.'),
          explanationBangla: String(
            raw.explanationBangla || 'মূল সূত্রটি ভালোভাবে মিলিয়ে দেখুন।'
          ),
          provenance: 'admin_import' as const,
          published: Boolean(raw.published),
        }))
        .filter((q) => Boolean(q.prompt && q.answer));

      if (normalized.length === 0) {
        throw new Error('No items had both "prompt" and "answer" fields.');
      }

      const written = await saveQuestionBankBatchAdmin(normalized);
      setJsonText('');
      await onChanged();
      onFlash(`Imported ${written} validated questions into Firestore.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'JSON import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setJsonText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !prompt.trim() || !answer.trim()) return;
    setSaving(true);
    try {
      const options = optionsText
        .split('|')
        .map((o) => o.trim())
        .filter(Boolean);
      const item: QuestionBankItem = {
        id: `qb_${module}_${Date.now()}`,
        module,
        title: title.trim(),
        cefr,
        topic: topic.trim() || 'General',
        difficulty,
        questionType,
        durationMin: Math.max(2, Number(durationMin) || 8),
        ...(module === 'listening'
          ? { transcript: passageOrTranscript.trim(), audioUrl: audioUrl.trim() || undefined, accent }
          : { passage: passageOrTranscript.trim() }),
        prompt: prompt.trim(),
        options: options.length > 0 ? options : undefined,
        answer: answer.trim(),
        explanation: explanation.trim() || 'Check the matching clue sentence carefully.',
        explanationBangla:
          explanationBangla.trim() || 'প্যাসেজ বা ট্রান্সক্রিপ্টের মূল সূত্রটি ভালোভাবে মিলিয়ে দেখুন।',
        provenance: 'original_curated',
        published: true,
      };
      await saveQuestionBankItemAdmin(item);
      setTitle('');
      setPassageOrTranscript('');
      setPrompt('');
      setAnswer('');
      setExplanation('');
      setExplanationBangla('');
      await onChanged();
      onFlash('Question published to Firestore Question Bank.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: QuestionBankItem) => {
    try {
      await saveQuestionBankItemAdmin({ ...item, published: !item.published });
      await onChanged();
      onFlash(`Updated "${item.title}" to ${!item.published ? 'Published' : 'Draft'}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteQuestionBankItemAdmin(id);
      await onChanged();
      onFlash('Question removed from Question Bank.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Honest Live Content Target Tracker */}
      <div className="glass-panel-strong rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl text-[#1E2320] dark:text-slate-100">
              Honest Content Inventory &amp; Long-Term Targets
            </h2>
            <p className="text-xs text-[#616763] dark:text-slate-400 mt-0.5">
              Live counts combine bundled original curated items plus Firestore documents. Progress bars reflect actual published volume vs your long-term A1–C2 target.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#24473B] dark:border-emerald-400 text-[#24473B] dark:text-emerald-300 text-xs font-medium hover:bg-[#EDF4F0] dark:hover:bg-emerald-500/15 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            {seeding ? 'Seeding…' : 'Seed Starter Bank & Models'}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {liveTotals.map((row) => {
            const pct = Math.min(100, (row.questions / row.targetQs) * 100);
            return (
              <div
                key={row.label}
                className="rounded-xl border border-[var(--glass-border-subtle)] bg-white/60 dark:bg-white/[0.04] p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1E2320] dark:text-slate-100">
                    {row.label}
                  </span>
                  <span className="font-mono text-[#616763] dark:text-slate-400 tabular-nums">
                    {row.activities} sets · {row.questions} Qs
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#24473B] dark:bg-emerald-400"
                    style={{ width: `${Math.max(0.8, pct)}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono text-[#616763] dark:text-slate-400 tabular-nums">
                  {pct.toFixed(2)}% of {row.targetQs.toLocaleString()} target · +{row.cloudCount} cloud
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 pt-1">
          {CEFR_ORDER.map((lv) => (
            <div
              key={lv}
              className="rounded-xl border border-[var(--glass-border-subtle)] bg-white/50 dark:bg-white/[0.03] px-3 py-2 text-center"
            >
              <div className="font-mono text-[11px] font-bold text-[#24473B] dark:text-emerald-400">
                {lv}
              </div>
              <div className="font-mono text-base font-semibold text-[#1E2320] dark:text-slate-100 tabular-nums">
                {cefrCounts[lv] || 0}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Batch Content Generator + QC Review Queue */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl text-[#1E2320] dark:text-slate-100 inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#24473B] dark:text-emerald-400" />
              AI Batch Generator &amp; QC Review Queue
            </h3>
            <p className="text-xs text-[#616763] dark:text-slate-400 mt-0.5">
              Generates unique drafts via server-side Gemini. Review duplicate and answer-key checks before publishing to Firestore.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            value={genModule}
            onChange={(e) => setGenModule(e.target.value as QuestionBankItem['module'])}
            className="glass-input px-3 py-2 text-xs rounded-xl"
          >
            <option value="reading">Reading</option>
            <option value="listening">Listening</option>
            <option value="writing">Writing</option>
            <option value="speaking">Speaking</option>
            <option value="grammar">Grammar</option>
            <option value="vocabulary">Vocabulary</option>
          </select>
          <select
            value={genCefr}
            onChange={(e) => setGenCefr(e.target.value as CefrLevel)}
            className="glass-input px-3 py-2 text-xs rounded-xl"
          >
            {CEFR_ORDER.map((lv) => (
              <option key={lv} value={lv}>
                CEFR {lv}
              </option>
            ))}
          </select>
          <select
            value={genTrack}
            onChange={(e) => setGenTrack(e.target.value)}
            className="glass-input px-3 py-2 text-xs rounded-xl"
          >
            {TRACKS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={genTopic}
            onChange={(e) => setGenTopic(e.target.value)}
            placeholder="Topic"
            className="glass-input px-3 py-2 text-xs rounded-xl"
          />
          <select
            value={genType}
            onChange={(e) => setGenType(e.target.value as PracticeQuestion['type'])}
            className="glass-input px-3 py-2 text-xs rounded-xl"
          >
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={genCount}
            onChange={(e) => setGenCount(Number(e.target.value))}
            className="glass-input px-3 py-2 text-xs rounded-xl font-mono"
          >
            {[3, 5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n} items
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleGenerateBatch}
          disabled={generating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] dark:bg-emerald-500 dark:text-slate-950 disabled:opacity-60 cursor-pointer"
        >
          {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {generating ? 'Generating batch…' : 'Generate draft batch'}
        </button>

        {qcQueue.length > 0 && (
          <div className="pt-4 border-t border-[var(--glass-border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#1E2320] dark:text-slate-100">
                QC Queue ({qcQueue.length} generated)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApproveQueue(false)}
                  disabled={approvingBatch}
                  className="px-3.5 py-1.5 rounded-xl glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 cursor-pointer"
                >
                  Save as Drafts
                </button>
                <button
                  type="button"
                  onClick={() => handleApproveQueue(true)}
                  disabled={approvingBatch}
                  className="px-3.5 py-1.5 rounded-xl bg-[#24473B] text-white text-xs font-medium dark:bg-emerald-500 dark:text-slate-950 cursor-pointer"
                >
                  {approvingBatch ? 'Saving…' : 'Approve & Publish All Valid'}
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {qcQueue.map((q) => {
                const flags = inspectItemQc(q, existingTitleSet);
                const hasWarn =
                  flags.duplicate || flags.missingAnswer || flags.invalidOption || flags.missingBangla;
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[var(--glass-border-subtle)] text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#1E2320] dark:text-slate-100">
                        {q.title} · {q.cefr}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQcQueue((prev) => prev.filter((x) => x.id !== q.id))}
                        className="text-[#888E89] hover:text-[#A63A3A] cursor-pointer"
                        aria-label="Discard draft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[#3F4541] dark:text-slate-200">{q.prompt}</p>
                    <p className="text-[#24473B] dark:text-emerald-300 font-mono">
                      Answer: {q.answer || '(missing)'}
                    </p>
                    {hasWarn ? (
                      <p className="inline-flex items-center gap-1.5 text-[#7A5119] dark:text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {[
                          flags.duplicate ? 'Duplicate title' : '',
                          flags.missingAnswer ? 'Missing answer' : '',
                          flags.invalidOption ? 'Answer not in options' : '',
                          flags.missingBangla ? 'Missing Bangla note' : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    ) : (
                      <p className="inline-flex items-center gap-1 text-[#2D5F4B] dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        QC passed
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bulk JSON Importer */}
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-editorial text-xl text-[#1E2320] dark:text-slate-100 inline-flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#24473B] dark:text-emerald-400" />
            Bulk JSON Import
          </h3>
          <label className="px-3 py-1.5 rounded-xl glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 cursor-pointer">
            Load .json file
            <input type="file" accept=".json,application/json" onChange={handleFileImport} className="hidden" />
          </label>
        </div>
        <textarea
          rows={4}
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder='[{"module":"reading","cefr":"B2","title":"Solar Desalination","topic":"Energy","prompt":"...","options":["A","B"],"answer":"A","explanation":"...","explanationBangla":"...","published":true}]'
          className="glass-input w-full p-3 rounded-xl text-xs font-mono"
        />
        <button
          type="button"
          onClick={handleBulkImport}
          disabled={importing || !jsonText.trim()}
          className="px-4 py-2 rounded-xl bg-[#24473B] text-white text-xs font-medium dark:bg-emerald-500 dark:text-slate-950 disabled:opacity-50 cursor-pointer"
        >
          {importing ? 'Importing…' : 'Validate & Import Batch'}
        </button>
      </div>

      {/* Add Question Form */}
      <form
        onSubmit={handleCreate}
        className="glass-panel rounded-2xl p-6 space-y-4"
      >
        <h3 className="font-editorial text-xl text-[#1E2320] dark:text-slate-100">Add Single Question</h3>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Exercise title"
            className="glass-input lg:col-span-2 px-3 py-2 text-sm rounded-xl"
            required
          />
          <select
            value={module}
            onChange={(e) => setModule(e.target.value as QuestionBankItem['module'])}
            className="glass-input px-3 py-2 text-sm rounded-xl"
          >
            <option value="reading">Reading</option>
            <option value="listening">Listening</option>
            <option value="writing">Writing</option>
            <option value="speaking">Speaking</option>
            <option value="grammar">Grammar</option>
            <option value="vocabulary">Vocabulary</option>
          </select>
          <select
            value={cefr}
            onChange={(e) => setCefr(e.target.value as CefrLevel)}
            className="glass-input px-3 py-2 text-sm rounded-xl"
          >
            {CEFR_ORDER.map((lv) => (
              <option key={lv} value={lv}>
                CEFR {lv}
              </option>
            ))}
          </select>
        </div>

        {duplicateFound && (
          <div className="flex items-center gap-2 rounded-xl border border-[#E8D5B5] bg-[#FDF7EC] px-3 py-2 text-xs text-[#7A5119]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            A question with this exact title already exists in the bank.
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (e.g. Environment)"
            className="glass-input px-3 py-2 text-sm rounded-xl"
          />
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
            className="glass-input px-3 py-2 text-sm rounded-xl"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="IELTS Level">IELTS Level</option>
          </select>
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value as PracticeQuestion['type'])}
            className="glass-input px-3 py-2 text-sm rounded-xl"
          >
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={60}
            value={durationMin}
            onChange={(e) => setDurationMin(Number(e.target.value))}
            className="glass-input px-3 py-2 text-sm rounded-xl"
            placeholder="Minutes"
          />
        </div>

        {module === 'listening' && (
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={accent}
              onChange={(e) => setAccent(e.target.value as ListeningAccent)}
              className="glass-input px-3 py-2 text-sm rounded-xl"
            >
              <option value="en-GB">British (en-GB)</option>
              <option value="en-US">American (en-US)</option>
              <option value="en-AU">Australian (en-AU)</option>
            </select>
            <input
              type="url"
              value={audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              placeholder="Optional MP3 audio URL (https://...)"
              className="glass-input sm:col-span-2 px-3 py-2 text-sm rounded-xl"
            />
          </div>
        )}

        <textarea
          rows={3}
          value={passageOrTranscript}
          onChange={(e) => setPassageOrTranscript(e.target.value)}
          placeholder={
            module === 'listening'
              ? 'Audio transcript (one speaker line per line)…'
              : 'Reading passage or exercise context…'
          }
          className="glass-input w-full px-3 py-2 text-sm rounded-xl"
        />

        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Question prompt"
          className="glass-input w-full px-3 py-2 text-sm rounded-xl"
          required
        />

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={optionsText}
            onChange={(e) => setOptionsText(e.target.value)}
            placeholder="Options separated by | (leave blank for short answer)"
            className="glass-input px-3 py-2 text-sm rounded-xl"
          />
          <input
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Exact correct answer"
            className="glass-input px-3 py-2 text-sm rounded-xl"
            required
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="English explanation"
            className="glass-input px-3 py-2 text-sm rounded-xl"
          />
          <input
            type="text"
            value={explanationBangla}
            onChange={(e) => setExplanationBangla(e.target.value)}
            placeholder="বাংলা ব্যাখ্যা"
            className="glass-input px-3 py-2 text-sm rounded-xl font-bangla"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] dark:bg-emerald-500 dark:text-slate-950 disabled:opacity-60 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {saving ? 'Saving…' : 'Publish Question'}
        </button>
      </form>

      {/* Existing Cloud Questions */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--glass-border-subtle)] font-editorial text-xl text-[#1E2320] dark:text-slate-100">
          Stored Cloud Questions ({items.length})
        </div>
        {items.length === 0 ? (
          <p className="p-6 text-xs text-[#616763] dark:text-slate-400">
            No Firestore question bank items yet. Use the AI Batch Generator, Bulk JSON Import, or click “Seed Starter Bank &amp; Models”.
          </p>
        ) : (
          <div className="divide-y divide-[var(--glass-border-subtle)]">
            {items.map((item) => (
              <div
                key={item.id}
                className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#1E2320] dark:text-slate-100 truncate">
                    {item.title}{' '}
                    <span className="font-mono text-xs text-[#24473B] dark:text-emerald-400">
                      ({item.cefr})
                    </span>
                  </p>
                  <p className="text-xs text-[#616763] dark:text-slate-400 capitalize">
                    {item.module} · {item.topic} · {item.questionType} ·{' '}
                    {item.published ? 'Published' : 'Draft'}
                    {item.provenance ? ` · ${item.provenance.replace('_', ' ')}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleToggle(item)}
                    className="px-2.5 py-1 rounded-lg glass-control text-xs text-[#1E2320] dark:text-slate-100 cursor-pointer"
                  >
                    {item.published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-[#888E89] hover:text-[#A63A3A] cursor-pointer"
                    aria-label="Delete question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
