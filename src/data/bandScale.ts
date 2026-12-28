export type ExamTrack = 'academic' | 'general';

export interface ConversionRow {
  band: number;
  listening: [number, number] | null;
  readingAcademic: [number, number] | null;
  readingGeneral: [number, number] | null;
  label: string;
  labelBn: string;
}

/**
 * Standard official IELTS raw score (out of 40) to band score conversion ranges.
 * Exact boundaries may vary slightly (±1 mark) depending on test version difficulty.
 */
export const CONVERSION_TABLE: ConversionRow[] = [
  {
    band: 9.0,
    listening: [39, 40],
    readingAcademic: [39, 40],
    readingGeneral: [40, 40],
    label: 'Expert User',
    labelBn: 'দক্ষ ব্যবহারকারী (Expert)',
  },
  {
    band: 8.5,
    listening: [37, 38],
    readingAcademic: [37, 38],
    readingGeneral: [39, 39],
    label: 'Very Good User',
    labelBn: 'অত্যন্ত ভালো ব্যবহারকারী',
  },
  {
    band: 8.0,
    listening: [35, 36],
    readingAcademic: [35, 36],
    readingGeneral: [37, 38],
    label: 'Very Good User',
    labelBn: 'খুব ভালো ব্যবহারকারী',
  },
  {
    band: 7.5,
    listening: [32, 34],
    readingAcademic: [33, 34],
    readingGeneral: [36, 36],
    label: 'Good User',
    labelBn: 'ভালো ব্যবহারকারী',
  },
  {
    band: 7.0,
    listening: [30, 31],
    readingAcademic: [30, 32],
    readingGeneral: [34, 35],
    label: 'Good User',
    labelBn: 'ভালো ব্যবহারকারী',
  },
  {
    band: 6.5,
    listening: [26, 29],
    readingAcademic: [27, 29],
    readingGeneral: [32, 33],
    label: 'Competent User',
    labelBn: 'যোগ্য ব্যবহারকারী',
  },
  {
    band: 6.0,
    listening: [23, 25],
    readingAcademic: [23, 26],
    readingGeneral: [30, 31],
    label: 'Competent User',
    labelBn: 'সক্ষম ব্যবহারকারী',
  },
  {
    band: 5.5,
    listening: [18, 22],
    readingAcademic: [19, 22],
    readingGeneral: [27, 29],
    label: 'Modest User',
    labelBn: 'মাঝারি ব্যবহারকারী',
  },
  {
    band: 5.0,
    listening: [16, 17],
    readingAcademic: [15, 18],
    readingGeneral: [23, 26],
    label: 'Modest User',
    labelBn: 'মোটামুটি ব্যবহারকারী',
  },
  {
    band: 4.5,
    listening: [13, 15],
    readingAcademic: [13, 14],
    readingGeneral: [19, 22],
    label: 'Limited User',
    labelBn: 'সীমিত ব্যবহারকারী',
  },
  {
    band: 4.0,
    listening: [10, 12],
    readingAcademic: [10, 12],
    readingGeneral: [15, 18],
    label: 'Limited User',
    labelBn: 'সীমিত ব্যবহারকারী',
  },
  {
    band: 3.5,
    listening: [8, 9],
    readingAcademic: [8, 9],
    readingGeneral: [12, 14],
    label: 'Extremely Limited',
    labelBn: 'অত্যন্ত সীমিত',
  },
  {
    band: 3.0,
    listening: [6, 7],
    readingAcademic: [6, 7],
    readingGeneral: [9, 11],
    label: 'Extremely Limited',
    labelBn: 'অত্যন্ত সীমিত',
  },
  {
    band: 2.5,
    listening: [4, 5],
    readingAcademic: [4, 5],
    readingGeneral: [6, 8],
    label: 'Intermittent User',
    labelBn: 'প্রাথমিক ব্যবহারকারী',
  },
];

export function formatRawRange(range: [number, number] | null): string {
  if (!range) return '—';
  return range[0] === range[1] ? `${range[0]}` : `${range[0]}–${range[1]}`;
}

export function getListeningBandFromRaw(raw: number): number {
  const clamped = Math.max(0, Math.min(40, Math.round(raw)));
  for (const row of CONVERSION_TABLE) {
    if (row.listening && clamped >= row.listening[0] && clamped <= row.listening[1]) {
      return row.band;
    }
  }
  if (clamped >= 2) return 2.0;
  if (clamped === 1) return 1.0;
  return 0.0;
}

export function getReadingBandFromRaw(raw: number, track: ExamTrack): number {
  const clamped = Math.max(0, Math.min(40, Math.round(raw)));
  for (const row of CONVERSION_TABLE) {
    const range = track === 'academic' ? row.readingAcademic : row.readingGeneral;
    if (range && clamped >= range[0] && clamped <= range[1]) {
      return row.band;
    }
  }
  if (track === 'academic') {
    if (clamped >= 2) return 2.0;
    if (clamped === 1) return 1.0;
    return 0.0;
  }
  if (clamped >= 4) return 2.0;
  if (clamped >= 2) return 1.5;
  if (clamped === 1) return 1.0;
  return 0.0;
}

export function getNextRawMilestone(
  raw: number,
  skill: 'listening' | 'reading',
  track: ExamTrack
): { targetBand: number; minRaw: number; needed: number } | null {
  const clamped = Math.max(0, Math.min(40, Math.round(raw)));
  const currentBand =
    skill === 'listening'
      ? getListeningBandFromRaw(clamped)
      : getReadingBandFromRaw(clamped, track);

  // CONVERSION_TABLE is sorted descending (9.0 -> 2.5)
  const higher = [...CONVERSION_TABLE]
    .reverse()
    .find((row) => {
      const range =
        skill === 'listening'
          ? row.listening
          : track === 'academic'
            ? row.readingAcademic
            : row.readingGeneral;
      return range && row.band > currentBand && range[0] > clamped;
    });

  if (!higher) return null;
  const range =
    skill === 'listening'
      ? higher.listening!
      : track === 'academic'
        ? higher.readingAcademic!
        : higher.readingGeneral!;

  return {
    targetBand: higher.band,
    minRaw: range[0],
    needed: range[0] - clamped,
  };
}

export function getTypicalRawForBand(
  band: number,
  skill: 'listening' | 'reading',
  track: ExamTrack
): number {
  const row = CONVERSION_TABLE.find((r) => r.band === band);
  if (!row) return 26;
  const range =
    skill === 'listening'
      ? row.listening
      : track === 'academic'
        ? row.readingAcademic
        : row.readingGeneral;
  if (!range) return 26;
  return range[0];
}

/**
 * Official IELTS overall band rounding:
 * .25 rounds up to .5; .75 rounds up to next whole band.
 */
export function calculateOverallIeltsBand(
  listening: number,
  reading: number,
  writing: number,
  speaking: number
): { rawAverage: number; roundedBand: number; roundingNote: string; roundingNoteBn: string } {
  const rawAverage = (listening + reading + writing + speaking) / 4;
  // Add tiny epsilon to handle floating-point precision on exact .25 / .75
  const roundedBand = Math.min(9.0, Math.max(0.0, Math.floor(rawAverage * 2 + 0.5 + 1e-9) / 2));
  const frac = Number((rawAverage - Math.floor(rawAverage)).toFixed(4));

  let roundingNote = `Exact average ${rawAverage.toFixed(3)} stays at ${roundedBand.toFixed(1)}.`;
  let roundingNoteBn = `গড় স্কোর ${rawAverage.toFixed(3)} সরাসরি ${roundedBand.toFixed(1)} ব্যান্ড হিসেবে গণ্য হয়েছে।`;

  if (Math.abs(rawAverage - roundedBand) > 1e-6) {
    if (frac >= 0.75) {
      roundingNote = `Average ${rawAverage.toFixed(3)} (fraction ≥ .75) rounds up to ${roundedBand.toFixed(1)}.`;
      roundingNoteBn = `গড় ${rawAverage.toFixed(3)} (.75 বা তার বেশি) তাই রাউন্ড আপ হয়ে ${roundedBand.toFixed(1)} হয়েছে।`;
    } else if (frac >= 0.25 && frac < 0.5) {
      roundingNote = `Average ${rawAverage.toFixed(3)} (fraction ≥ .25) rounds up to ${roundedBand.toFixed(1)}.`;
      roundingNoteBn = `গড় ${rawAverage.toFixed(3)} (.25 বা তার বেশি) তাই রাউন্ড আপ হয়ে ${roundedBand.toFixed(1)} হয়েছে।`;
    } else {
      roundingNote = `Average ${rawAverage.toFixed(3)} rounds to nearest half band ${roundedBand.toFixed(1)}.`;
      roundingNoteBn = `গড় ${rawAverage.toFixed(3)} নিকটতম হাফ-ব্যান্ড ${roundedBand.toFixed(1)}-এ রাউন্ড হয়েছে।`;
    }
  }

  return { rawAverage, roundedBand, roundingNote, roundingNoteBn };
}

/**
 * Official IELTS Writing weighted calculation: Task 2 carries double weight of Task 1.
 */
export function calculateWritingBand(task1: number, task2: number): number {
  const weighted = (task1 + task2 * 2) / 3;
  return Math.floor(weighted * 2 + 0.5 + 1e-9) / 2;
}

export function getBandDescriptor(band: number): { label: string; labelBn: string } {
  const row = CONVERSION_TABLE.find((r) => band >= r.band);
  if (row) return { label: row.label, labelBn: row.labelBn };
  if (band > 0) return { label: 'Non User / Basic', labelBn: 'প্রাথমিক স্তর' };
  return { label: 'Did Not Attempt', labelBn: 'পরীক্ষা দেওয়া হয়নি' };
}
