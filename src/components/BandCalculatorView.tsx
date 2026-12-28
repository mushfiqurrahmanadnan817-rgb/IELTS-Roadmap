import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  RefreshCw,
  RotateCcw,
  Target,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  CONVERSION_TABLE,
  calculateOverallIeltsBand,
  calculateWritingBand,
  formatRawRange,
  getBandDescriptor,
  getListeningBandFromRaw,
  getNextRawMilestone,
  getReadingBandFromRaw,
  getTypicalRawForBand,
  type ExamTrack,
} from '../data/bandScale';

const BAND_OPTIONS = [
  0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9,
];

export function BandCalculatorView() {
  const { state, updateTargetBand, setRoute } = useStore();

  const [track, setTrack] = useState<ExamTrack>('academic');
  const [listeningRaw, setListeningRaw] = useState<number>(() =>
    getTypicalRawForBand(state.skillBands.listening || 6.5, 'listening', 'academic')
  );
  const [readingRaw, setReadingRaw] = useState<number>(() =>
    getTypicalRawForBand(state.skillBands.reading || 6.5, 'reading', 'academic')
  );
  const [writingBand, setWritingBand] = useState<number>(state.skillBands.writing || 6.5);
  const [useWritingTasks, setUseWritingTasks] = useState(false);
  const [writingTask1, setWritingTask1] = useState<number>(state.skillBands.writing || 6.5);
  const [writingTask2, setWritingTask2] = useState<number>(state.skillBands.writing || 6.5);
  const [speakingBand, setSpeakingBand] = useState<number>(state.skillBands.speaking || 6.5);
  const [targetInput, setTargetInput] = useState<number>(state.targetBand || 7.5);
  const [targetSaved, setTargetSaved] = useState(false);
  const [compactTable, setCompactTable] = useState(false);

  const effectiveWriting = useMemo(
    () => (useWritingTasks ? calculateWritingBand(writingTask1, writingTask2) : writingBand),
    [useWritingTasks, writingTask1, writingTask2, writingBand]
  );

  const listeningBand = useMemo(() => getListeningBandFromRaw(listeningRaw), [listeningRaw]);
  const readingBand = useMemo(
    () => getReadingBandFromRaw(readingRaw, track),
    [readingRaw, track]
  );

  const overall = useMemo(
    () =>
      calculateOverallIeltsBand(listeningBand, readingBand, effectiveWriting, speakingBand),
    [listeningBand, readingBand, effectiveWriting, speakingBand]
  );

  const descriptor = getBandDescriptor(overall.roundedBand);
  const listeningNext = getNextRawMilestone(listeningRaw, 'listening', track);
  const readingNext = getNextRawMilestone(readingRaw, 'reading', track);

  const listeningPct = Math.round((listeningRaw / 40) * 100);
  const readingPct = Math.round((readingRaw / 40) * 100);

  // Calculate how many total +0.5 skill steps are needed to reach next overall band
  const nextOverallTarget = Math.min(9.0, overall.roundedBand + 0.5);
  const minSumNeeded =
    overall.roundedBand >= 9.0
      ? 36
      : nextOverallTarget === Math.floor(nextOverallTarget)
        ? // Whole band needs average >= target - 0.25 (e.g. 6.75 -> 7.0)
          (nextOverallTarget - 0.25) * 4
        : // Half band needs average >= target - 0.25 (e.g. 6.25 -> 6.5)
          (nextOverallTarget - 0.25) * 4;
  const currentSum = listeningBand + readingBand + effectiveWriting + speakingBand;
  const extraSkillPointsNeeded = Math.max(0, Number((minSumNeeded - currentSum).toFixed(1)));
  const gapToTarget = Math.max(0, Number((targetInput - overall.roundedBand).toFixed(1)));

  const visibleRows = useMemo(() => {
    if (!compactTable) return CONVERSION_TABLE;
    return CONVERSION_TABLE.filter(
      (r) =>
        Math.abs(r.band - listeningBand) <= 1.5 ||
        Math.abs(r.band - readingBand) <= 1.5 ||
        r.band === overall.roundedBand
    );
  }, [compactTable, listeningBand, readingBand, overall.roundedBand]);

  const handleSyncFromProfile = () => {
    setListeningRaw(getTypicalRawForBand(state.skillBands.listening, 'listening', track));
    setReadingRaw(getTypicalRawForBand(state.skillBands.reading, 'reading', track));
    setWritingBand(state.skillBands.writing);
    setWritingTask1(state.skillBands.writing);
    setWritingTask2(state.skillBands.writing);
    setSpeakingBand(state.skillBands.speaking);
    setTargetInput(state.targetBand);
  };

  const handleReset = () => {
    setListeningRaw(30);
    setReadingRaw(track === 'academic' ? 30 : 34);
    setWritingBand(6.5);
    setWritingTask1(6.5);
    setWritingTask2(6.5);
    setSpeakingBand(6.5);
    setUseWritingTasks(false);
  };

  const handleSaveTarget = () => {
    updateTargetBand(targetInput);
    setTargetSaved(true);
    setTimeout(() => setTargetSaved(false), 2200);
  };

  const showBangla = state.languageHint === 'en-bn';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <p className="text-xs text-[#616763] mb-1">
            Official IELTS 0–40 Raw Score Estimator &amp; Rounding Calculator
          </p>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] leading-[1.08] text-[#1E2320]">
            Band Score <span className="italic font-normal text-[#24473B]">Calculator.</span>
          </h1>
          {showBangla && (
            <p className="text-sm font-bangla text-[#525854] mt-1.5">
              আপনার Listening ও Reading সঠিক উত্তরের সংখ্যা (0–40) দিলে সাথে সাথে ব্যান্ড স্কোর, Overall গড় এবং কনভার্সন টেবিল আপডেট হবে।
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
            {(['academic', 'general'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTrack(t)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  track === t ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
                }`}
              >
                {t === 'academic' ? 'Academic' : 'General Training'}
              </button>
            ))}
          </div>
          <button
            onClick={handleSyncFromProfile}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDD8CE] bg-white text-xs font-medium text-[#3F4541] hover:bg-[#F4F1EA] cursor-pointer whitespace-nowrap"
            title="Load your current module bands"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Profile
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDD8CE] bg-white text-xs font-medium text-[#616763] hover:bg-[#F4F1EA] cursor-pointer whitespace-nowrap"
            title="Reset calculator"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split: 4 Inputs (Left) + Overall Band Result (Right) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Skill Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* Listening Raw Score Card */}
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#4A749C]">Listening · Raw Score (0–40)</p>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="font-editorial text-4xl text-[#1E2320] tabular-nums">
                    {listeningRaw}
                    <span className="text-lg text-[#7C827D] font-sans"> / 40</span>
                  </span>
                  <span className="text-xs font-mono text-[#616763] tabular-nums">
                    {listeningPct}%
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#616763]">Estimated Band</p>
                <p className="font-editorial text-4xl text-[#4A749C] tabular-nums leading-none mt-1">
                  {listeningBand.toFixed(1)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={40}
                value={listeningRaw}
                onChange={(e) => setListeningRaw(Number(e.target.value))}
                className="flex-1 accent-[#4A749C] cursor-pointer"
                aria-label="Listening raw score"
              />
              <input
                type="number"
                min={0}
                max={40}
                value={listeningRaw}
                onChange={(e) =>
                  setListeningRaw(Math.max(0, Math.min(40, Number(e.target.value) || 0)))
                }
                className="w-16 px-2.5 py-1.5 text-center font-mono text-sm rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] tabular-nums focus:outline-none focus:border-[#4A749C]"
              />
            </div>

            <p className="text-xs text-[#525854] tabular-nums">
              {listeningNext ? (
                <>
                  Need <strong className="text-[#1E2320]">+{listeningNext.needed}</strong> more
                  correct answer{listeningNext.needed === 1 ? '' : 's'} ({listeningNext.minRaw}/40)
                  to reach <strong className="text-[#4A749C]">Band {listeningNext.targetBand.toFixed(1)}</strong>.
                </>
              ) : (
                <strong className="text-[#24473B]">Maximum Band 9.0 achieved in Listening!</strong>
              )}
            </p>
          </div>

          {/* Reading Raw Score Card */}
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#3B6D59]">
                  Reading ({track === 'academic' ? 'Academic' : 'General Training'}) · Raw Score (0–40)
                </p>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="font-editorial text-4xl text-[#1E2320] tabular-nums">
                    {readingRaw}
                    <span className="text-lg text-[#7C827D] font-sans"> / 40</span>
                  </span>
                  <span className="text-xs font-mono text-[#616763] tabular-nums">
                    {readingPct}%
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#616763]">Estimated Band</p>
                <p className="font-editorial text-4xl text-[#3B6D59] tabular-nums leading-none mt-1">
                  {readingBand.toFixed(1)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={40}
                value={readingRaw}
                onChange={(e) => setReadingRaw(Number(e.target.value))}
                className="flex-1 accent-[#3B6D59] cursor-pointer"
                aria-label="Reading raw score"
              />
              <input
                type="number"
                min={0}
                max={40}
                value={readingRaw}
                onChange={(e) =>
                  setReadingRaw(Math.max(0, Math.min(40, Number(e.target.value) || 0)))
                }
                className="w-16 px-2.5 py-1.5 text-center font-mono text-sm rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] tabular-nums focus:outline-none focus:border-[#3B6D59]"
              />
            </div>

            <p className="text-xs text-[#525854] tabular-nums">
              {readingNext ? (
                <>
                  Need <strong className="text-[#1E2320]">+{readingNext.needed}</strong> more
                  correct answer{readingNext.needed === 1 ? '' : 's'} ({readingNext.minRaw}/40)
                  to reach <strong className="text-[#3B6D59]">Band {readingNext.targetBand.toFixed(1)}</strong>.
                </>
              ) : (
                <strong className="text-[#24473B]">Maximum Band 9.0 achieved in Reading!</strong>
              )}
            </p>
          </div>

          {/* Writing & Speaking Cards */}
          <div className="grid sm:grid-cols-2 gap-5">
            {/* Writing */}
            <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#A66E38]">Writing</p>
                  <button
                    onClick={() => setUseWritingTasks((v) => !v)}
                    className="text-[11px] text-[#616763] underline hover:text-[#1E2320] mt-0.5 cursor-pointer"
                  >
                    {useWritingTasks ? 'Enter single band' : 'Use Task 1 + Task 2'}
                  </button>
                </div>
                <span className="font-editorial text-4xl text-[#A66E38] tabular-nums leading-none">
                  {effectiveWriting.toFixed(1)}
                </span>
              </div>

              {useWritingTasks ? (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#525854]">Task 1 (1/3 weight)</span>
                    <select
                      value={writingTask1}
                      onChange={(e) => setWritingTask1(Number(e.target.value))}
                      className="px-2 py-1 rounded-md border border-[#DDD8CE] bg-[#FAF8F3] font-mono tabular-nums"
                    >
                      {BAND_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#525854]">Task 2 (2/3 weight)</span>
                    <select
                      value={writingTask2}
                      onChange={(e) => setWritingTask2(Number(e.target.value))}
                      className="px-2 py-1 rounded-md border border-[#DDD8CE] bg-[#FAF8F3] font-mono tabular-nums"
                    >
                      {BAND_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 pt-1">
                  <input
                    type="range"
                    min={0}
                    max={9}
                    step={0.5}
                    value={writingBand}
                    onChange={(e) => setWritingBand(Number(e.target.value))}
                    className="flex-1 accent-[#A66E38] cursor-pointer"
                    aria-label="Writing band score"
                  />
                  <select
                    value={writingBand}
                    onChange={(e) => setWritingBand(Number(e.target.value))}
                    className="px-2 py-1.5 text-xs font-mono rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] tabular-nums"
                  >
                    {BAND_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b.toFixed(1)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Speaking */}
            <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#7B5B8A]">Speaking</p>
                  <p className="text-[11px] text-[#7C827D] mt-0.5">Face-to-face interview</p>
                </div>
                <span className="font-editorial text-4xl text-[#7B5B8A] tabular-nums leading-none">
                  {speakingBand.toFixed(1)}
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="range"
                  min={0}
                  max={9}
                  step={0.5}
                  value={speakingBand}
                  onChange={(e) => setSpeakingBand(Number(e.target.value))}
                  className="flex-1 accent-[#7B5B8A] cursor-pointer"
                  aria-label="Speaking band score"
                />
                <select
                  value={speakingBand}
                  onChange={(e) => setSpeakingBand(Number(e.target.value))}
                  className="px-2 py-1.5 text-xs font-mono rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] tabular-nums"
                >
                  {BAND_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b.toFixed(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Overall Result Card */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="bg-[#24473B] text-white rounded-2xl p-7 space-y-5">
            <div className="flex items-center justify-between text-xs text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5" />
                Estimated Overall Band
              </span>
              <span className="capitalize">{track === 'academic' ? 'Academic' : 'General'}</span>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="font-editorial text-7xl leading-none tabular-nums">
                  {overall.roundedBand.toFixed(1)}
                </div>
                <p className="text-sm font-medium text-[#D6ECE1] mt-2">{descriptor.label}</p>
                {showBangla && (
                  <p className="text-xs font-bangla text-white/80 mt-0.5">{descriptor.labelBn}</p>
                )}
              </div>
              <div className="text-right text-xs text-white/75 space-y-1 tabular-nums">
                <div>Exact average</div>
                <div className="font-mono text-xl text-white font-semibold">
                  {overall.rawAverage.toFixed(3)}
                </div>
              </div>
            </div>

            {/* 4-Skill Breakdown Strip */}
            <div className="grid grid-cols-4 gap-2 pt-4 border-t border-white/15 text-center">
              {[
                { label: 'L', band: listeningBand },
                { label: 'R', band: readingBand },
                { label: 'W', band: effectiveWriting },
                { label: 'S', band: speakingBand },
              ].map((s) => (
                <div key={s.label} className="bg-white/10 rounded-lg py-2 px-1">
                  <div className="text-[10.5px] text-white/70">{s.label}</div>
                  <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">
                    {s.band.toFixed(1)}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-white/85 leading-relaxed">
              {overall.roundingNote}
              {showBangla && (
                <span className="block font-bangla text-[#D6ECE1] mt-1">
                  {overall.roundingNoteBn}
                </span>
              )}
            </p>
          </div>

          {/* Target & Next Threshold Simulator */}
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2320]">
                <Target className="w-4 h-4 text-[#24473B]" />
                Target Band Goal
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={targetInput}
                  onChange={(e) => setTargetInput(Number(e.target.value))}
                  className="px-2.5 py-1 text-xs font-mono rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] tabular-nums"
                >
                  {[5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((b) => (
                    <option key={b} value={b}>
                      {b.toFixed(1)}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleSaveTarget}
                  className="px-2.5 py-1 rounded-lg bg-[#EDF4F0] text-[#24473B] text-xs font-medium hover:bg-[#DFECE5] cursor-pointer whitespace-nowrap"
                >
                  {targetSaved ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3 h-3" /> Saved
                    </span>
                  ) : (
                    'Set Goal'
                  )}
                </button>
              </div>
            </div>

            <div className="h-2 rounded-full bg-[#EFECE5] overflow-hidden">
              <div
                className="h-full bg-[#24473B] rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (overall.roundedBand / Math.max(1, targetInput)) * 100)}%`,
                }}
              />
            </div>

            <div className="text-xs text-[#525854] space-y-1.5 tabular-nums">
              {gapToTarget > 0 ? (
                <p>
                  Gap to goal:{' '}
                  <strong className="text-[#1E2320]">{gapToTarget.toFixed(1)} band</strong>.
                </p>
              ) : (
                <p className="font-medium text-[#24473B]">
                  You have reached your target band of {targetInput.toFixed(1)}!
                </p>
              )}

              {overall.roundedBand < 9.0 && extraSkillPointsNeeded > 0 && (
                <p className="text-[#616763]">
                  To reach <strong>Overall {nextOverallTarget.toFixed(1)}</strong>, add a total of{' '}
                  <strong>+{extraSkillPointsNeeded.toFixed(1)}</strong> across any of the 4 skills
                  (for example, raise one skill by +{Math.min(9, extraSkillPointsNeeded).toFixed(1)}{' '}
                  or split gains across Listening &amp; Reading).
                </p>
              )}
            </div>

            <button
              onClick={() => setRoute('mocks')}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] hover:bg-[#F1EDE4] text-xs font-medium text-[#1E2320] transition-colors cursor-pointer"
            >
              Test Yourself With a Timed Mock
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>
      </div>

      {/* Dynamic Raw Score Conversion Table */}
      <section className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-[#EFECE5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl text-[#1E2320]">
              Listening &amp; Reading Raw Score Conversion Table
            </h2>
            <p className="text-xs text-[#616763] mt-1 font-bangla">
              {showBangla
                ? 'যেকোনো সারিতে ক্লিক করলে Listening বা Reading স্কোর সাথে সাথে আপডেট হবে। বর্তমান স্কোর হাইলাইট করা আছে।'
                : 'Click any band row to jump your Listening or Reading score to that threshold. Current matches are highlighted.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
            <button
              onClick={() => setCompactTable(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                !compactTable ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
              }`}
            >
              Full Table
            </button>
            <button
              onClick={() => setCompactTable(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                compactTable ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
              }`}
            >
              Near My Score
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[660px]">
            <thead className="border-b border-[#EFECE5] bg-[#FAF8F3] text-xs text-[#616763]">
              <tr>
                <th className="py-3.5 px-5 font-medium">Band</th>
                <th className="py-3.5 px-5 font-medium">Listening (0–40)</th>
                <th className="py-3.5 px-5 font-medium">
                  Reading · Academic
                  {track === 'academic' && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#24473B]">(Active)</span>
                  )}
                </th>
                <th className="py-3.5 px-5 font-medium">
                  Reading · General
                  {track === 'general' && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#24473B]">(Active)</span>
                  )}
                </th>
                <th className="py-3.5 px-5 font-medium">Descriptor</th>
                <th className="py-3.5 px-5 font-medium text-right">Quick Set</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EEE7]">
              {visibleRows.map((row) => {
                const isL = row.band === listeningBand;
                const isR = row.band === readingBand;
                const isOverall = row.band === overall.roundedBand;
                const activeRange =
                  track === 'academic' ? row.readingAcademic : row.readingGeneral;

                return (
                  <tr
                    key={row.band}
                    className={`transition-colors ${
                      isOverall
                        ? 'bg-[#EDF4F0]/80'
                        : isL || isR
                          ? 'bg-[#FAF7F0]'
                          : 'hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <td className="py-3 px-5">
                      <span className="font-editorial text-xl text-[#1E2320] tabular-nums">
                        {row.band.toFixed(1)}
                      </span>
                      {isOverall && (
                        <span className="ml-2 text-[10.5px] font-medium text-[#24473B]">
                          Overall
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-5 font-mono tabular-nums text-xs">
                      <span
                        className={
                          isL
                            ? 'inline-block px-2 py-0.5 rounded bg-[#EBF2F7] text-[#2A5379] font-semibold'
                            : 'text-[#3F4541]'
                        }
                      >
                        {formatRawRange(row.listening)}
                      </span>
                      {isL && <span className="ml-1.5 text-[10.5px] text-[#4A749C]">You</span>}
                    </td>

                    <td
                      className={`py-3 px-5 font-mono tabular-nums text-xs ${
                        track === 'academic' ? 'text-[#1E2320]' : 'text-[#888E89]'
                      }`}
                    >
                      <span
                        className={
                          isR && track === 'academic'
                            ? 'inline-block px-2 py-0.5 rounded bg-[#EDF4F0] text-[#24473B] font-semibold'
                            : ''
                        }
                      >
                        {formatRawRange(row.readingAcademic)}
                      </span>
                      {isR && track === 'academic' && (
                        <span className="ml-1.5 text-[10.5px] text-[#3B6D59]">You</span>
                      )}
                    </td>

                    <td
                      className={`py-3 px-5 font-mono tabular-nums text-xs ${
                        track === 'general' ? 'text-[#1E2320]' : 'text-[#888E89]'
                      }`}
                    >
                      <span
                        className={
                          isR && track === 'general'
                            ? 'inline-block px-2 py-0.5 rounded bg-[#EDF4F0] text-[#24473B] font-semibold'
                            : ''
                        }
                      >
                        {formatRawRange(row.readingGeneral)}
                      </span>
                      {isR && track === 'general' && (
                        <span className="ml-1.5 text-[10.5px] text-[#3B6D59]">You</span>
                      )}
                    </td>

                    <td className="py-3 px-5 text-xs text-[#525854]">
                      <div>{row.label}</div>
                      {showBangla && (
                        <div className="font-bangla text-[11px] text-[#7C827D]">{row.labelBn}</div>
                      )}
                    </td>

                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {row.listening && (
                          <button
                            onClick={() => setListeningRaw(row.listening![0])}
                            className="px-2 py-1 text-[11px] rounded border border-[#DDD8CE] bg-white hover:bg-[#EBF2F7] text-[#3F4541] cursor-pointer"
                            title={`Set Listening to ${row.listening[0]}/40`}
                          >
                            L:{row.listening[0]}
                          </button>
                        )}
                        {activeRange && (
                          <button
                            onClick={() => setReadingRaw(activeRange[0])}
                            className="px-2 py-1 text-[11px] rounded border border-[#DDD8CE] bg-white hover:bg-[#EDF4F0] text-[#3F4541] cursor-pointer"
                            title={`Set Reading to ${activeRange[0]}/40`}
                          >
                            R:{activeRange[0]}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3.5 bg-[#FAF8F3] border-t border-[#EFECE5] text-[11.5px] text-[#616763] font-bangla">
          Note: Official raw-to-band thresholds vary slightly (±1 mark) across test papers depending on relative difficulty.
          {showBangla &&
            ' পরীক্ষার প্রশ্নের কঠিনতার ওপর ভিত্তি করে আসল কনভার্সন ১ নম্বর কম-বেশি হতে পারে।'}
        </div>
      </section>
    </div>
  );
}
