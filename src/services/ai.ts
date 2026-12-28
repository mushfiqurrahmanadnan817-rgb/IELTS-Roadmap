import type {
  CefrLevel,
  GrammarDiagnosticIssue,
  PracticeQuestion,
  QuestionBankItem,
  RoadmapRecommendation,
  SpeakingEvaluation,
  WritingEvaluation,
} from '../types/ielts';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 50000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The request timed out. Please try again.');
    }
    throw new Error('Network error while reaching the server. Please try again.');
  } finally {
    window.clearTimeout(timeoutId);
  }

  const rawText = await res.text();
  const trimmed = rawText.trim();
  const isJson =
    (res.headers.get('content-type') || '').includes('application/json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (!isJson) {
    if (res.status === 504 || res.status === 502 || res.status === 503) {
      throw new Error('The server took too long to respond. Please try again in a moment.');
    }
    throw new Error(
      `Server returned an unexpected response (${res.status || 'network'}). Please retry.`
    );
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    throw new Error('Received an invalid response format from the server. Please try again.');
  }

  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string' && data.error
        ? data.error
        : 'Request failed. Please try again.'
    );
  }
  return data as T;
}

export function evaluateWritingApi(payload: {
  taskType: 'Task 1' | 'Task 2';
  prompt: string;
  essay: string;
}) {
  return postJson<WritingEvaluation>('/api/ai/evaluate-writing', payload);
}

export function evaluateSpeakingApi(payload: {
  part: 'Part 1' | 'Part 2' | 'Part 3';
  question: string;
  transcript: string;
  durationSec: number;
}) {
  return postJson<SpeakingEvaluation>('/api/ai/evaluate-speaking', payload);
}

export function translateSentenceApi(payload: { sentence: string; context?: string }) {
  return postJson<{
    bangla: string;
    patternNote: string;
    keywords: Array<{ word: string; meaningBangla: string; usage: string }>;
  }>('/api/ai/translate-sentence', payload);
}

export function explainClueApi(payload: {
  module: 'Reading' | 'Listening';
  question: string;
  correctAnswer: string;
  userAnswer: string;
  excerpt: string;
}) {
  return postJson<{
    whatToListenFor: string;
    nextTimeTip: string;
    clueQuote: string;
    explanationBangla: string;
  }>('/api/ai/explain-clue', payload);
}

export function checkGrammarApi(payload: { text: string }) {
  return postJson<{
    correctedText: string;
    summaryBangla: string;
    issues: GrammarDiagnosticIssue[];
  }>('/api/ai/check-grammar', payload);
}

export interface DictionaryLookupResult {
  word: string;
  bangla: string;
  definition: string;
  explanationBangla?: string;
  pos: string;
  cefr?: CefrLevel;
  ipa: string;
  ipaUk?: string;
  ipaUs?: string;
  example: string;
  exampleBangla: string;
  synonyms: Array<{ word: string; bangla: string }>;
  antonyms: Array<{ word: string; bangla: string }>;
  collocations: string[];
  wordFamily?: Array<{ form: string; pos: string; bangla: string }>;
}

export function lookupWordApi(payload: { word: string; sentence?: string }) {
  return postJson<DictionaryLookupResult>('/api/ai/lookup-word', payload);
}

export function recommendRoadmapApi(payload: {
  bands: Record<string, number>;
  targetBand: number;
  topMistakes: string[];
}) {
  return postJson<{
    focusHeadline: string;
    weeklyAdviceBangla: string;
    tasks: RoadmapRecommendation[];
  }>('/api/ai/recommend-roadmap', payload);
}

export function generateQuestionBatchApi(payload: {
  module: QuestionBankItem['module'];
  cefr: CefrLevel;
  track: string;
  topic: string;
  questionType: PracticeQuestion['type'];
  count: number;
}) {
  return postJson<{ items: QuestionBankItem[] }>('/api/ai/generate-batch', payload);
}

export interface GeneratedPracticeSetResponse {
  id: string;
  module: 'reading' | 'listening' | 'grammar';
  track: 'track-a' | 'track-b';
  cefr: CefrLevel;
  title: string;
  topic: string;
  durationMin: number;
  accent?: 'en-GB' | 'en-US' | 'en-AU';
  passage?: string[];
  transcript?: Array<{
    speaker: string;
    time: string;
    text: string;
    isClue?: boolean;
    questionId?: string;
  }>;
  vocabNotes?: Array<{ word: string; bangla: string; meaning: string }>;
  grammarNote?: string;
  pronunciationNote?: string;
  questions: PracticeQuestion[];
}

export function generatePracticeSetApi(payload: {
  module: 'reading' | 'listening' | 'grammar';
  track: 'track-a' | 'track-b';
  cefr: CefrLevel;
  topic?: string;
  questionCount?: number;
}) {
  return postJson<GeneratedPracticeSetResponse>('/api/ai/generate-practice', payload);
}

export interface PronunciationCoachResult {
  accuracy: number;
  fluency: number;
  completeness: number;
  clarity: number;
  words: Array<{
    word: string;
    status: 'correct' | 'close' | 'missed';
    ipa: string;
    tip?: string;
  }>;
  stressTip: string;
  intonationTip: string;
  summaryBangla: string;
}

export function coachPronunciationApi(payload: {
  targetSentence: string;
  spokenTranscript: string;
  accent?: 'en-GB' | 'en-US' | 'en-AU';
}) {
  return postJson<PronunciationCoachResult>('/api/ai/coach-pronunciation', payload);
}

export interface SpeakingFollowupResult {
  examinerReaction: string;
  followUpQuestion: string;
  band8Tip: string;
  tipBangla: string;
}

export function speakingFollowupApi(payload: {
  part: string;
  topic: string;
  lastQuestion: string;
  userAnswer: string;
}) {
  return postJson<SpeakingFollowupResult>('/api/ai/speaking-followup', payload);
}

export interface FullListeningSectionResult {
  testId: string;
  sectionIndex: number;
  sectionTitle: string;
  transcript: Array<{ speaker: string; time: string; text: string; isClue?: boolean }>;
  mapLandmarks?: Array<{ letter: string; label: string }>;
  questions: Array<{
    id: string;
    sectionIndex: number;
    prompt: string;
    type: string;
    options?: string[];
    answer: string;
    clueQuote: string;
    explanation: string;
    explanationBangla: string;
  }>;
}

export interface FullReadingPassageResult {
  testId: string;
  passageIndex: number;
  passageTitle: string;
  paragraphs: string[];
  vocabNotes?: Array<{ word: string; bangla: string; meaning: string }>;
  questions: Array<{
    id: string;
    passageIndex: number;
    prompt: string;
    type: string;
    options?: string[];
    answer: string;
    clueQuote: string;
    explanation: string;
    explanationBangla: string;
  }>;
}

export interface FullWritingTestResult {
  testId: string;
  title: string;
  topic: string;
  bandTier: string;
  task1: {
    chartType: string;
    prompt: string;
    unit?: string;
    labels: string[];
    series: Array<{ name: string; values: number[] }>;
    sampleBand7: string;
    sampleBand8: string;
    sampleBand9: string;
    tipsBangla: string;
  };
  task2: {
    essayType: string;
    prompt: string;
    sampleBand7: string;
    sampleBand8: string;
    sampleBand9: string;
    tipsBangla: string;
  };
}

export interface FullSpeakingTestResult {
  testId: string;
  title: string;
  topic: string;
  bandTier: string;
  part1: Array<{ question: string; sampleBand8: string; tipBangla: string }>;
  part2: {
    cueCardTitle: string;
    bullets: string[];
    followUps: string[];
    sampleBand8: string;
    sampleBand9: string;
    tipBangla: string;
  };
  part3: Array<{ question: string; sampleBand8: string; sampleBand9: string; tipBangla: string }>;
}

export function generateFullTestSectionApi<T>(payload: {
  module: 'listening' | 'reading' | 'writing' | 'speaking';
  testId: string;
  title: string;
  topic: string;
  bandTier: string;
  accent?: 'en-GB' | 'en-US' | 'en-AU';
  sectionIndex?: number;
  passageIndex?: number;
  chartType?: string;
  essayType?: string;
  hasMap?: boolean;
}) {
  return postJson<T>('/api/ai/generate-full-test', payload);
}

