import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  Clock,
  Headphones,
  Layers,
  Loader2,
  Mic,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  IELTS_TEST_CATALOG,
  listeningRawToBand,
  MODULE_TARGETS,
  readingAcademicRawToBand,
  readingGeneralRawToBand,
  type BandTier,
  type IeltsModule,
  type IeltsTestBlueprint,
} from '../data/ieltsCatalog';
import {
  fetchUserGeneratedTests,
  fetchUserTestProgress,
  saveUserGeneratedTest,
  saveUserTestProgress,
  type StoredGeneratedTest,
  type StoredTestProgress,
} from '../lib/firestoreStore';
import {
  generateFullTestSectionApi,
  type FullListeningSectionResult,
  type FullReadingPassageResult,
  type FullSpeakingTestResult,
  type FullWritingTestResult,
} from '../services/ai';
import { Task1ChartSvg } from './Task1ChartSvg';
import { ListeningMapSvg } from './ListeningMapSvg';

const PAGE_SIZE = 12;
const BAND_FILTER_OPTIONS: Array<'All' | BandTier> = [
  'All',
  'Band 5–6',
  'Band 6–7',
  'Band 7–8',
  'Band 8–9',
];

export function TestBankHubView() {
  const { user } = useAuth();
  const { setRoute, logPracticeSession, addMistakes } = useStore();
  const [moduleTab, setModuleTab] = useState<IeltsModule>('listening');
  const [bandFilter, setBandFilter] = useState<'All' | BandTier>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'ready' | 'queued'>('All');
  const [page, setPage] = useState(1);

  const [storedTests, setStoredTests] = useState<Record<string, StoredGeneratedTest>>({});
  const [progressMap, setProgressMap] = useState<Record<string, StoredTestProgress>>({});
  const [loadingCloud, setLoadingCloud] = useState(true);

  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [genProgressLabel, setGenProgressLabel] = useState('');
  const [batchRunning, setBatchRunning] = useState(false);
  const batchStopRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active full test runner state
  const [activeBlueprint, setActiveBlueprint] = useState<IeltsTestBlueprint | null>(null);
  const [activeSubTab, setActiveSubTab] = useState(0);
  const [readingScale, setReadingScale] = useState<'academic' | 'general'>('academic');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [playingSec, setPlayingSec] = useState(false);
  const [sampleBandTab, setSampleBandTab] = useState<'7' | '8' | '9'>('8');
  const [prepSec, setPrepSec] = useState(60);
  const [speakSec, setSpeakSec] = useState(120);
  const [timerMode, setTimerMode] = useState<'idle' | 'prep' | 'speak'>('idle');

  useEffect(() => {
    if (!user?.uid) {
      setLoadingCloud(false);
      return;
    }
    let mounted = true;
    setLoadingCloud(true);
    Promise.all([fetchUserGeneratedTests(user.uid), fetchUserTestProgress(user.uid)])
      .then(([tests, prog]) => {
        if (!mounted) return;
        const tMap: Record<string, StoredGeneratedTest> = {};
        tests.forEach((t) => {
          tMap[t.id] = t;
        });
        const pMap: Record<string, StoredTestProgress> = {};
        prog.forEach((p) => {
          pMap[p.testId] = p;
        });
        setStoredTests(tMap);
        setProgressMap(pMap);
      })
      .finally(() => {
        if (mounted) setLoadingCloud(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!activeBlueprint || submitted) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [activeBlueprint, submitted]);

  useEffect(() => {
    if (timerMode === 'idle') return;
    const t = setInterval(() => {
      if (timerMode === 'prep') {
        setPrepSec((s) => {
          if (s <= 1) {
            setTimerMode('speak');
            return 0;
          }
          return s - 1;
        });
      } else {
        setSpeakSec((s) => {
          if (s <= 1) {
            setTimerMode('idle');
            return 0;
          }
          return s - 1;
        });
      }
    }, 1000);
    return () => clearInterval(t);
  }, [timerMode]);

  const stopAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingSec(false);
  };

  const playSectionAudio = (
    lines: Array<{ speaker: string; text: string }>,
    accent: 'en-GB' | 'en-US' | 'en-AU' = 'en-GB'
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    stopAudio();
    setPlayingSec(true);
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase()));
    let i = 0;
    const next = () => {
      if (i >= lines.length) {
        setPlayingSec(false);
        return;
      }
      const u = new SpeechSynthesisUtterance(lines[i].text);
      u.lang = accent;
      u.rate = 0.96;
      if (matched) u.voice = matched;
      u.onend = () => {
        i += 1;
        next();
      };
      u.onerror = () => setPlayingSec(false);
      window.speechSynthesis.speak(u);
    };
    next();
  };

  // Real verified live counts
  const countsByModule = useMemo(() => {
    const res = {
      listening: { ready: 0, questions: 0 },
      reading: { ready: 0, questions: 0 },
      writing: { ready: 0, questions: 0 },
      speaking: { ready: 0, questions: 0 },
    };
    Object.values(storedTests).forEach((t) => {
      if (res[t.module]) {
        res[t.module].ready += 1;
        res[t.module].questions += t.questionCount || 0;
      }
    });
    return res;
  }, [storedTests]);

  const filteredCatalog = useMemo(() => {
    return IELTS_TEST_CATALOG.filter((bp) => {
      if (bp.module !== moduleTab) return false;
      if (bandFilter !== 'All' && bp.bandTier !== bandFilter) return false;
      const isReady = Boolean(storedTests[bp.id]);
      if (statusFilter === 'ready' && !isReady) return false;
      if (statusFilter === 'queued' && isReady) return false;
      return true;
    });
  }, [moduleTab, bandFilter, statusFilter, storedTests]);

  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / PAGE_SIZE));
  const pagedItems = filteredCatalog.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const generateOneTest = async (bp: IeltsTestBlueprint): Promise<StoredGeneratedTest | null> => {
    if (!user?.uid) {
      setErrorMsg('Please sign in to persist generated IELTS tests in your cloud library.');
      return null;
    }
    setGeneratingId(bp.id);
    setErrorMsg(null);

    try {
      let payload: unknown;
      let questionCount = 0;

      if (bp.module === 'listening') {
        const sections: FullListeningSectionResult[] = [];
        for (let s = 1; s <= 4; s += 1) {
          setGenProgressLabel(`Generating ${bp.id} · Section ${s}/4 (8 Qs)…`);
          const secData = await generateFullTestSectionApi<FullListeningSectionResult>({
            module: 'listening',
            testId: bp.id,
            title: bp.title,
            topic: bp.topic,
            bandTier: bp.bandTier,
            accent: bp.accent,
            sectionIndex: s,
            hasMap: bp.hasMap,
          });
          sections.push(secData);
          questionCount += secData.questions.length;
        }
        payload = { sections, accent: bp.accent || 'en-GB' };
      } else if (bp.module === 'reading') {
        const passages: FullReadingPassageResult[] = [];
        for (let p = 1; p <= 3; p += 1) {
          setGenProgressLabel(`Generating ${bp.id} · Passage ${p}/3…`);
          const pData = await generateFullTestSectionApi<FullReadingPassageResult>({
            module: 'reading',
            testId: bp.id,
            title: bp.title,
            topic: bp.topic,
            bandTier: bp.bandTier,
            passageIndex: p,
          });
          passages.push(pData);
          questionCount += pData.questions.length;
        }
        payload = { passages };
      } else if (bp.module === 'writing') {
        setGenProgressLabel(`Generating ${bp.id} · Task 1 chart + Task 2 + Band 7/8/9 samples…`);
        const wData = await generateFullTestSectionApi<FullWritingTestResult>({
          module: 'writing',
          testId: bp.id,
          title: bp.title,
          topic: bp.topic,
          bandTier: bp.bandTier,
          chartType: bp.chartType,
          essayType: bp.essayType,
        });
        payload = wData;
        questionCount = 2;
      } else {
        setGenProgressLabel(`Generating ${bp.id} · Parts 1, 2 & 3 + Band 8/9 samples…`);
        const sData = await generateFullTestSectionApi<FullSpeakingTestResult>({
          module: 'speaking',
          testId: bp.id,
          title: bp.title,
          topic: bp.topic,
          bandTier: bp.bandTier,
        });
        payload = sData;
        questionCount = (sData.part1?.length || 0) + 1 + (sData.part3?.length || 0);
      }

      const record: StoredGeneratedTest = {
        id: bp.id,
        userId: user.uid,
        module: bp.module,
        title: bp.title,
        topic: bp.topic,
        bandTier: bp.bandTier,
        questionCount,
        status: 'ready',
        payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await saveUserGeneratedTest(user.uid, {
        id: record.id,
        module: record.module,
        title: record.title,
        topic: record.topic,
        bandTier: record.bandTier,
        questionCount: record.questionCount,
        status: 'ready',
        payload: record.payload,
      });
      setStoredTests((prev) => ({ ...prev, [record.id]: record }));
      return record;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : `Failed to generate ${bp.id}`);
      return null;
    } finally {
      setGeneratingId(null);
      setGenProgressLabel('');
    }
  };

  const handleRunBatch = async (count = 2) => {
    const queue = IELTS_TEST_CATALOG.filter(
      (bp) => bp.module === moduleTab && !storedTests[bp.id]
    ).slice(0, count);
    if (queue.length === 0) return;
    batchStopRef.current = false;
    setBatchRunning(true);
    for (const bp of queue) {
      if (batchStopRef.current) break;
      await generateOneTest(bp);
    }
    setBatchRunning(false);
  };

  const openGeneratedTest = (bp: IeltsTestBlueprint) => {
    const prev = progressMap[bp.id];
    stopAudio();
    setActiveBlueprint(bp);
    setActiveSubTab(0);
    setAnswers(prev?.answers || {});
    setElapsedSec(prev?.elapsedSec || 0);
    setSubmitted(prev?.submitted || false);
    setPrepSec(60);
    setSpeakSec(120);
    setTimerMode('idle');
  };

  const persistProgress = async (
    bp: IeltsTestBlueprint,
    nextAnswers: Record<string, string>,
    isSub: boolean,
    rawScore?: number,
    estBand?: number
  ) => {
    if (!user?.uid) return;
    const rec: StoredTestProgress = {
      testId: bp.id,
      userId: user.uid,
      module: bp.module,
      title: bp.title,
      answers: nextAnswers,
      elapsedSec,
      submitted: isSub,
      rawScore,
      estimatedBand: estBand,
      updatedAt: new Date().toISOString(),
    };
    setProgressMap((p) => ({ ...p, [bp.id]: rec }));
    await saveUserTestProgress(user.uid, {
      testId: bp.id,
      module: bp.module,
      title: bp.title,
      answers: nextAnswers,
      elapsedSec,
      submitted: isSub,
      rawScore,
      estimatedBand: estBand,
    });
  };

  // --- Full Interactive Test Runner ---
  if (activeBlueprint && storedTests[activeBlueprint.id]) {
    const stored = storedTests[activeBlueprint.id];
    const fmtTime = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(
      elapsedSec % 60
    ).padStart(2, '0')}`;

    if (activeBlueprint.module === 'listening') {
      const p = stored.payload as {
        sections: FullListeningSectionResult[];
        accent: 'en-GB' | 'en-US' | 'en-AU';
      };
      const sections = p.sections || [];
      const current = sections[activeSubTab] || sections[0];
      const allQs = sections.flatMap((s) => s.questions);
      const correctCount = allQs.filter(
        (q) => (answers[q.id] || '').trim().toLowerCase() === q.answer.trim().toLowerCase()
      ).length;
      const scaledOutOf40 = Math.round((correctCount / Math.max(1, allQs.length)) * 40);
      const band = listeningRawToBand(scaledOutOf40);

      const handleFinishListening = () => {
        setSubmitted(true);
        persistProgress(activeBlueprint, answers, true, correctCount, band);
        logPracticeSession({
          module: 'listening',
          track: activeBlueprint.bandTier === 'Band 8–9' ? 'track-b' : 'track-a',
          cefr: activeBlueprint.bandTier === 'Band 8–9' ? 'C1' : 'B2',
          totalQuestions: allQs.length,
          correctCount,
          durationSec: Math.max(30, elapsedSec),
          scorePct: Math.round((correctCount / Math.max(1, allQs.length)) * 100),
        });
        const wrong = allQs
          .filter((q) => (answers[q.id] || '').trim().toLowerCase() !== q.answer.trim().toLowerCase())
          .slice(0, 12)
          .map((q) => ({
            module: 'listening' as const,
            source: activeBlueprint.title,
            original: answers[q.id] || 'blank',
            corrected: q.answer,
            type: q.type,
            explanation: q.explanation,
            explanationBangla: q.explanationBangla,
          }));
        if (wrong.length > 0) addMistakes(wrong);
      };

      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--glass-border-subtle)]">
            <button
              onClick={() => {
                stopAudio();
                persistProgress(activeBlueprint, answers, submitted);
                setActiveBlueprint(null);
              }}
              className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Save &amp; Back to 80×4 Bank
            </button>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <Clock className="w-3.5 h-3.5" /> {fmtTime}
              </span>
              {!submitted ? (
                <button
                  onClick={handleFinishListening}
                  className="px-4 py-1.5 rounded-lg bg-[#0284C7] text-white font-medium cursor-pointer"
                >
                  Submit Test ({allQs.length} Qs)
                </button>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {correctCount}/{allQs.length} · Est. Band {band.toFixed(1)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sections.map((s, idx) => (
              <button
                key={idx}
                onClick={() => {
                  stopAudio();
                  setActiveSubTab(idx);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  activeSubTab === idx
                    ? 'bg-[#0284C7] text-white'
                    : 'glass-control text-[var(--text-secondary)]'
                }`}
              >
                Section {s.sectionIndex} ({s.questions.length} Qs)
              </button>
            ))}
          </div>

          {current && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="glass-panel-strong rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-[#0284C7] dark:text-sky-400">
                        Section {current.sectionIndex} · {p.accent}
                      </p>
                      <h2 className="font-editorial text-xl text-[var(--text-primary)]">
                        {current.sectionTitle}
                      </h2>
                    </div>
                    <button
                      onClick={() =>
                        playingSec
                          ? stopAudio()
                          : playSectionAudio(current.transcript || [], p.accent || 'en-GB')
                      }
                      className="w-11 h-11 rounded-full bg-[#0284C7] text-white flex items-center justify-center cursor-pointer shrink-0"
                      aria-label={playingSec ? 'Pause section audio' : 'Play section audio'}
                    >
                      {playingSec ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </button>
                  </div>
                  {/* Simulated Audio Level Bar */}
                  <div className="flex items-end gap-1 h-10 px-2 py-2 rounded-xl bg-sky-500/10">
                    {Array.from({ length: 28 }).map((_, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-full transition-all"
                        style={{
                          height: `${playingSec ? 30 + ((i * 23) % 68) : 20 + ((i * 11) % 35)}%`,
                          backgroundColor: playingSec ? '#38BDF8' : 'rgba(56,189,248,0.45)',
                        }}
                      />
                    ))}
                  </div>
                  {current.mapLandmarks && current.mapLandmarks.length > 0 && (
                    <ListeningMapSvg landmarks={current.mapLandmarks} />
                  )}
                  {submitted ? (
                    <div className="space-y-2 pt-2 border-t border-[var(--glass-border-subtle)] max-h-80 overflow-y-auto">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Transcript Unlocked (click any word for EN–BN dictionary)
                      </p>
                      {current.transcript.map((line, i) => (
                        <p key={i} className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          <span className="font-mono text-[var(--text-muted)] mr-1">{line.time}</span>
                          <strong className="text-[var(--text-primary)]">{line.speaker}:</strong>{' '}
                          {line.text}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      Audio-first mode: transcript and answer keys reveal only after you submit.
                    </p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                {current.questions.map((q, idx) => {
                  const val = answers[q.id] || '';
                  const ok = val.trim().toLowerCase() === q.answer.trim().toLowerCase();
                  return (
                    <div key={q.id} className="glass-panel rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          <span className="font-mono text-[var(--text-muted)] mr-1.5">
                            {(current.sectionIndex - 1) * 8 + idx + 1}.
                          </span>
                          {q.prompt}
                        </p>
                        {submitted &&
                          (ok ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                          ))}
                      </div>
                      {q.options && q.options.length > 0 ? (
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              disabled={submitted}
                              onClick={() => {
                                const next = { ...answers, [q.id]: opt };
                                setAnswers(next);
                              }}
                              className={`text-left px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
                                val === opt
                                  ? 'border-[#0284C7] bg-sky-500/15 text-[var(--text-primary)] font-medium'
                                  : 'glass-control text-[var(--text-secondary)]'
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
                          value={val}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Write your answer…"
                          className="glass-input w-full px-3 py-1.5 rounded-lg text-xs"
                        />
                      )}
                      {submitted && (
                        <div className="pt-2 border-t border-[var(--glass-border-subtle)] text-[11.5px] space-y-1">
                          <p className="text-[var(--text-primary)]">
                            Answer: <strong>{q.answer}</strong>
                          </p>
                          <p className="text-[var(--text-muted)]">{q.explanation}</p>
                          <p className="font-bangla text-emerald-700 dark:text-emerald-300">
                            {q.explanationBangla}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Question Navigator Grid */}
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center gap-1.5">
            {allQs.map((q, i) => {
              const answered = Boolean((answers[q.id] || '').trim());
              const ok = answered && answers[q.id].trim().toLowerCase() === q.answer.trim().toLowerCase();
              return (
                <button
                  key={q.id}
                  onClick={() => setActiveSubTab(q.sectionIndex - 1)}
                  className={`w-7 h-7 rounded-md text-[11px] font-mono tabular-nums cursor-pointer ${
                    submitted
                      ? ok
                        ? 'bg-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      : answered
                      ? 'bg-[#0284C7] text-white'
                      : 'glass-control text-[var(--text-muted)]'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (activeBlueprint.module === 'reading') {
      const p = stored.payload as { passages: FullReadingPassageResult[] };
      const passages = p.passages || [];
      const current = passages[activeSubTab] || passages[0];
      const allQs = passages.flatMap((ps) => ps.questions);
      const correctCount = allQs.filter(
        (q) => (answers[q.id] || '').trim().toLowerCase() === q.answer.trim().toLowerCase()
      ).length;
      const band =
        readingScale === 'academic'
          ? readingAcademicRawToBand(correctCount)
          : readingGeneralRawToBand(correctCount);

      const handleFinishReading = () => {
        setSubmitted(true);
        persistProgress(activeBlueprint, answers, true, correctCount, band);
        logPracticeSession({
          module: 'reading',
          track: activeBlueprint.bandTier === 'Band 8–9' ? 'track-b' : 'track-a',
          cefr: activeBlueprint.bandTier === 'Band 8–9' ? 'C1' : 'B2',
          totalQuestions: allQs.length,
          correctCount,
          durationSec: Math.max(30, elapsedSec),
          scorePct: Math.round((correctCount / Math.max(1, allQs.length)) * 100),
        });
      };

      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--glass-border-subtle)]">
            <button
              onClick={() => {
                persistProgress(activeBlueprint, answers, submitted);
                setActiveBlueprint(null);
              }}
              className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Save &amp; Back to 80×4 Bank
            </button>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
              <select
                value={readingScale}
                onChange={(e) => setReadingScale(e.target.value as 'academic' | 'general')}
                className="glass-input px-2 py-1 rounded-lg"
              >
                <option value="academic">Academic Scale</option>
                <option value="general">General Scale</option>
              </select>
              <span className="text-[var(--text-muted)]">
                <Clock className="w-3.5 h-3.5 inline mr-1" />
                {fmtTime} / 60:00
              </span>
              {!submitted ? (
                <button
                  onClick={handleFinishReading}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-medium cursor-pointer"
                >
                  Submit Test ({allQs.length} Qs)
                </button>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {correctCount}/{allQs.length} · Est. Band {band.toFixed(1)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {passages.map((ps, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSubTab(idx)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  activeSubTab === idx
                    ? 'bg-emerald-600 text-white'
                    : 'glass-control text-[var(--text-secondary)]'
                }`}
              >
                Passage {ps.passageIndex} ({ps.questions.length} Qs)
              </button>
            ))}
          </div>

          {current && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <article className="lg:col-span-6 glass-panel-strong rounded-2xl p-6 space-y-4 max-h-[700px] overflow-y-auto">
                <h2 className="font-editorial text-2xl text-[var(--text-primary)]">
                  {current.passageTitle}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Click or double-click any English word for instant EN–BN dictionary &amp; IPA.
                </p>
                {current.paragraphs.map((para, i) => (
                  <p key={i} className="text-[14.5px] leading-[1.75] text-[var(--text-secondary)]">
                    <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 mr-2">
                      {String.fromCharCode(65 + i)}.
                    </span>
                    {para}
                  </p>
                ))}
              </article>

              <div className="lg:col-span-6 space-y-3 max-h-[700px] overflow-y-auto pr-1">
                {current.questions.map((q, idx) => {
                  const val = answers[q.id] || '';
                  const ok = val.trim().toLowerCase() === q.answer.trim().toLowerCase();
                  return (
                    <div key={q.id} className="glass-panel rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          <span className="font-mono text-[var(--text-muted)] mr-1.5">
                            {idx + 1}.
                          </span>
                          {q.prompt}
                        </p>
                        {submitted &&
                          (ok ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                          ))}
                      </div>
                      {q.options && q.options.length > 0 ? (
                        <div className="space-y-1.5">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              disabled={submitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
                                val === opt
                                  ? 'border-emerald-500 bg-emerald-500/15 text-[var(--text-primary)] font-medium'
                                  : 'glass-control text-[var(--text-secondary)]'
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
                          value={val}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Type exact answer…"
                          className="glass-input w-full px-3 py-1.5 rounded-lg text-xs"
                        />
                      )}
                      {submitted && (
                        <div className="pt-2 border-t border-[var(--glass-border-subtle)] text-[11.5px] space-y-1">
                          <p className="text-[var(--text-primary)]">
                            Answer: <strong>{q.answer}</strong>
                          </p>
                          <p className="italic text-[var(--text-muted)]">“{q.clueQuote}”</p>
                          <p className="text-[var(--text-secondary)]">{q.explanation}</p>
                          <p className="font-bangla text-emerald-700 dark:text-emerald-300">
                            {q.explanationBangla}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeBlueprint.module === 'writing') {
      const w = stored.payload as FullWritingTestResult;
      const task = activeSubTab === 0 ? w.task1 : w.task2;
      const draftKey = `${activeBlueprint.id}_t${activeSubTab + 1}`;
      const draft = answers[draftKey] || '';
      const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
      const targetWords = activeSubTab === 0 ? 150 : 250;

      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--glass-border-subtle)]">
            <button
              onClick={() => {
                persistProgress(activeBlueprint, answers, submitted);
                setActiveBlueprint(null);
              }}
              className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to 80×4 Bank
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveSubTab(0)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  activeSubTab === 0 ? 'bg-amber-600 text-white' : 'glass-control'
                }`}
              >
                Task 1 (20 min)
              </button>
              <button
                onClick={() => setActiveSubTab(1)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  activeSubTab === 1 ? 'bg-amber-600 text-white' : 'glass-control'
                }`}
              >
                Task 2 (40 min)
              </button>
              <button
                onClick={() => setRoute('writing')}
                className="px-3 py-1.5 rounded-lg bg-[#24473B] dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-medium cursor-pointer"
              >
                Open AI Examiner
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="glass-panel-strong rounded-2xl p-6 space-y-4">
                <p className="text-xs font-mono text-amber-600 dark:text-amber-400">
                  {activeSubTab === 0 ? w.task1.chartType : w.task2.essayType} · {w.bandTier}
                </p>
                <p className="text-sm leading-relaxed text-[var(--text-primary)]">{task.prompt}</p>
                {activeSubTab === 0 && (
                  <Task1ChartSvg
                    data={{
                      chartType: w.task1.chartType,
                      unit: w.task1.unit,
                      labels: w.task1.labels,
                      series: w.task1.series,
                    }}
                  />
                )}
              </div>

              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <textarea
                  rows={11}
                  value={draft}
                  onChange={(e) => setAnswers((p) => ({ ...p, [draftKey]: e.target.value }))}
                  placeholder={`Write at least ${targetWords} words…`}
                  className="glass-input w-full rounded-xl p-4 text-sm leading-relaxed"
                />
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className={words >= targetWords ? 'text-emerald-500' : 'text-amber-500'}>
                    {words} / {targetWords} words
                  </span>
                  <button
                    onClick={() => persistProgress(activeBlueprint, answers, false)}
                    className="px-3 py-1.5 rounded-lg glass-control cursor-pointer"
                  >
                    Save Draft
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 glass-panel-strong rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Model Responses</h3>
                <div className="flex gap-1 p-0.5 glass-control rounded-lg text-xs">
                  {(['7', '8', '9'] as const).map((b) => (
                    <button
                      key={b}
                      onClick={() => setSampleBandTab(b)}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        sampleBandTab === b ? 'bg-amber-600 text-white font-semibold' : ''
                      }`}
                    >
                      Band {b}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs leading-[1.75] text-[var(--text-secondary)] whitespace-pre-wrap">
                {sampleBandTab === '7'
                  ? task.sampleBand7
                  : sampleBandTab === '8'
                  ? task.sampleBand8
                  : task.sampleBand9}
              </p>
              <div className="pt-3 border-t border-[var(--glass-border-subtle)] text-xs font-bangla text-emerald-700 dark:text-emerald-300 leading-relaxed">
                <strong>বাংলা টিপস:</strong> {task.tipsBangla}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Speaking full mock (Parts 1, 2, 3)
    const sp = stored.payload as FullSpeakingTestResult;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--glass-border-subtle)]">
          <button
            onClick={() => setActiveBlueprint(null)}
            className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to 80×4 Bank
          </button>
          <div className="flex items-center gap-2">
            {['Part 1', 'Part 2 Cue Card', 'Part 3 Discussion'].map((label, idx) => (
              <button
                key={label}
                onClick={() => setActiveSubTab(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  activeSubTab === idx ? 'bg-violet-600 text-white' : 'glass-control'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {activeSubTab === 0 && (
          <div className="grid md:grid-cols-2 gap-4">
            {(sp.part1 || []).map((item, i) => (
              <div key={i} className="glass-panel-strong rounded-2xl p-5 space-y-3">
                <p className="font-editorial text-lg text-[var(--text-primary)]">
                  {i + 1}. {item.question}
                </p>
                <p className="text-xs italic text-[var(--text-secondary)] leading-relaxed">
                  Band 8 Sample: “{item.sampleBand8}”
                </p>
                <p className="text-xs font-bangla text-emerald-700 dark:text-emerald-300">
                  {item.tipBangla}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeSubTab === 1 && sp.part2 && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 glass-panel-strong rounded-2xl p-6 space-y-4">
              <p className="text-xs font-mono text-violet-500">Part 2 · Cue Card</p>
              <h2 className="font-editorial text-2xl text-[var(--text-primary)]">
                {sp.part2.cueCardTitle}
              </h2>
              <ul className="list-disc pl-5 text-sm text-[var(--text-secondary)] space-y-1">
                {sp.part2.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--glass-border-subtle)] text-xs font-mono tabular-nums">
                <button
                  onClick={() => {
                    setPrepSec(60);
                    setSpeakSec(120);
                    setTimerMode(timerMode === 'prep' ? 'idle' : 'prep');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 text-white cursor-pointer"
                >
                  {timerMode === 'prep' ? `Prep ${prepSec}s` : 'Start 1m Prep'}
                </button>
                <button
                  onClick={() => {
                    setSpeakSec(120);
                    setTimerMode(timerMode === 'speak' ? 'idle' : 'speak');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white cursor-pointer"
                >
                  {timerMode === 'speak' ? `Speak ${speakSec}s` : 'Start 2m Turn'}
                </button>
              </div>
            </div>
            <div className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4 text-xs leading-relaxed">
              <div>
                <p className="font-semibold text-[var(--text-primary)] mb-1">Band 8 Sample</p>
                <p className="text-[var(--text-secondary)]">{sp.part2.sampleBand8}</p>
              </div>
              <div className="pt-3 border-t border-[var(--glass-border-subtle)]">
                <p className="font-semibold text-[var(--text-primary)] mb-1">Band 9 Sample</p>
                <p className="text-[var(--text-secondary)]">{sp.part2.sampleBand9}</p>
              </div>
              <p className="font-bangla text-emerald-700 dark:text-emerald-300">
                {sp.part2.tipBangla}
              </p>
            </div>
          </div>
        )}

        {activeSubTab === 2 && (
          <div className="space-y-4">
            {(sp.part3 || []).map((item, i) => (
              <div key={i} className="glass-panel-strong rounded-2xl p-5 space-y-3">
                <p className="font-editorial text-lg text-[var(--text-primary)]">
                  {i + 1}. {item.question}
                </p>
                <div className="grid md:grid-cols-2 gap-4 text-xs leading-relaxed">
                  <p className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)] block mb-1">Band 8:</strong>
                    {item.sampleBand8}
                  </p>
                  <p className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)] block mb-1">Band 9:</strong>
                    {item.sampleBand9}
                  </p>
                </div>
                <p className="text-xs font-bangla text-emerald-700 dark:text-emerald-300">
                  {item.tipBangla}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- Main 320-Test Catalog & Verified Continuation Engine ---
  const totalReady = Object.values(countsByModule).reduce((a, b) => a + b.ready, 0);
  const totalQuestionsVerified = Object.values(countsByModule).reduce((a, b) => a + b.questions, 0);

  return (
    <div className="space-y-7">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--glass-border-subtle)]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.8rem)] leading-[1.1] text-[var(--text-primary)] text-balance">
            80×4 Official IELTS <span className="italic font-normal text-[#0284C7] dark:text-sky-400">Test Bank.</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-2xl">
            320 unique, non-duplicated exam blueprints (80 per module). Generate and persist real multi-section tests directly into Firestore — honest live counters, zero filler.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {batchRunning ? (
            <button
              onClick={() => {
                batchStopRef.current = true;
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium cursor-pointer"
            >
              Pause Batch Queue
            </button>
          ) : (
            <button
              onClick={() => handleRunBatch(2)}
              disabled={Boolean(generatingId)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-medium disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Generate Next 2 ({moduleTab})
            </button>
          )}
        </div>
      </header>

      {/* Honest Live Verification Matrix */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {([
          { id: 'listening' as const, label: 'Listening', icon: Headphones, accent: '#38BDF8', targetQ: MODULE_TARGETS.listening.totalQuestions },
          { id: 'reading' as const, label: 'Reading', icon: BookMarked, accent: '#10B981', targetQ: MODULE_TARGETS.reading.totalQuestions },
          { id: 'writing' as const, label: 'Writing', icon: PenTool, accent: '#F59E0B', targetQ: MODULE_TARGETS.writing.totalQuestions },
          { id: 'speaking' as const, label: 'Speaking', icon: Mic, accent: '#A78BFA', targetQ: MODULE_TARGETS.speaking.totalQuestions },
        ]).map((m) => {
          const Icon = m.icon;
          const st = countsByModule[m.id];
          const pct = Math.min(100, Math.round((st.ready / 80) * 100));
          return (
            <button
              key={m.id}
              onClick={() => {
                setModuleTab(m.id);
                setPage(1);
              }}
              className={`text-left glass-panel rounded-2xl p-5 space-y-3 cursor-pointer ${
                moduleTab === m.id ? 'ring-2 ring-sky-400/60' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">{m.label}</span>
                <Icon className="w-4 h-4" style={{ color: m.accent }} />
              </div>
              <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-2xl font-semibold text-[var(--text-primary)]">{st.ready}</span>
                <span className="text-xs text-[var(--text-muted)]">/ 80 ready</span>
              </div>
              <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.max(st.ready > 0 ? 3 : 0, pct)}%`, backgroundColor: m.accent }} />
              </div>
              <p className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                {st.questions.toLocaleString()} / {m.targetQ.toLocaleString()} Qs verified
              </p>
            </button>
          );
        })}
      </div>

      {genProgressLabel && (
        <div className="glass-panel rounded-xl px-4 py-3 flex items-center gap-3 text-xs text-sky-600 dark:text-sky-300">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{genProgressLabel}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-mono tabular-nums">
          <Layers className="w-3.5 h-3.5" />
          <span>
            Cloud verified: {totalReady}/320 tests · {totalQuestionsVerified.toLocaleString()} questions saved
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bandFilter}
            onChange={(e) => {
              setBandFilter(e.target.value as 'All' | BandTier);
              setPage(1);
            }}
            className="glass-input px-3 py-1.5 rounded-lg text-xs"
          >
            {BAND_FILTER_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b === 'All' ? 'All Band Tiers' : b}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | 'ready' | 'queued');
              setPage(1);
            }}
            className="glass-input px-3 py-1.5 rounded-lg text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="ready">Ready in Cloud</option>
            <option value="queued">Queued Blueprint</option>
          </select>
        </div>
      </div>

      {/* Paginated 12-per-page Grid */}
      {loadingCloud ? (
        <div className="glass-panel rounded-2xl p-10 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading verified Firestore test bank…
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pagedItems.map((bp) => {
            const ready = storedTests[bp.id];
            const prog = progressMap[bp.id];
            const isBusy = generatingId === bp.id;
            return (
              <div key={bp.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                    <span>
                      {bp.bandTier} · {bp.durationMin} min
                    </span>
                    <span className={ready ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                      {ready ? `Ready · ${ready.questionCount} Qs` : 'Queued'}
                    </span>
                  </div>
                  <h3 className="font-editorial text-lg text-[var(--text-primary)] leading-snug">
                    {bp.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {bp.topic}
                    {bp.accent ? ` · ${bp.accent.replace('en-', '')}` : ''}
                    {bp.chartType ? ` · ${bp.chartType}` : ''}
                    {bp.hasMap ? ' · Map' : ''}
                  </p>
                </div>

                {ready ? (
                  <button
                    onClick={() => openGeneratedTest(bp)}
                    className="w-full py-2 px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-medium cursor-pointer"
                  >
                    {prog?.submitted
                      ? `Review (Band ${prog.estimatedBand?.toFixed(1) || '—'})`
                      : prog
                      ? 'Resume Test'
                      : 'Start Full Test'}
                  </button>
                ) : (
                  <button
                    disabled={Boolean(generatingId)}
                    onClick={() => generateOneTest(bp)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl glass-control hover:bg-black/5 dark:hover:bg-white/10 text-xs font-medium text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Generating…
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        Generate &amp; Save
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between pt-2 text-xs font-mono tabular-nums">
        <span className="text-[var(--text-muted)]">
          Page {page} of {totalPages} ({filteredCatalog.length} tests)
        </span>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg glass-control disabled:opacity-40 cursor-pointer"
          >
            Prev
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-lg glass-control disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
