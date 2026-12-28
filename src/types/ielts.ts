export type RouteId =
  | 'today'
  | 'roadmap'
  | 'library'
  | 'circle'
  | 'homework'
  | 'cambridge-finder'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'speaking'
  | 'mocks'
  | 'performance'
  | 'band-calculator'
  | 'vocabulary'
  | 'grammar'
  | 'grammar-checker'
  | 'mistakes'
  | 'leaderboard'
  | 'profile'
  | 'admin'
  | 'cefr-hub'
  | 'pronunciation'
  | 'phrasal-verbs'
  | 'idioms'
  | 'model-answers'
  | 'test-bank';

export type SkillKey = 'listening' | 'reading' | 'writing' | 'speaking';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'IELTS Level';
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'B2+' | 'C1' | 'C2';
export type IeltsTrack = 'track-a' | 'track-b';
export type ListeningAccent = 'en-GB' | 'en-US' | 'en-AU';

export interface PracticeSessionLog {
  id: string;
  module: 'reading' | 'listening' | 'grammar' | 'vocabulary' | 'writing' | 'speaking';
  track: IeltsTrack;
  cefr: CefrLevel;
  totalQuestions: number;
  correctCount: number;
  durationSec: number;
  scorePct: number;
  createdAt: string;
}
export type GrammarDiagnosticCategory =
  | 'Tenses'
  | 'Sentence Structure'
  | 'Voice & Speech'
  | 'Parts of Speech'
  | 'Advanced Grammar';
export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface UserProfile {
  uid: string;
  accountId: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  institution: string;
  onboardingComplete: boolean;
  status: 'active' | 'suspended';
  proficiencyLevel: CefrLevel;
  targetBand: number;
  streakDays: number;
  xp: number;
  languageHint: 'en-bn' | 'en';
  diagnosticComplete: number;
  skillBands: Record<SkillKey, number>;
  bandHistory: Record<SkillKey, BandPoint[]>;
  activeStudyDays: number[];
  completedReadingIds: string[];
  completedListeningIds: string[];
  completedGrammarIds: string[];
  roadmapHeadline: string;
  roadmapAdviceBangla: string;
  roadmapTasks: RoadmapRecommendation[];
  lastBookId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BandPoint {
  attempt: number;
  label: string;
  score: number;
  date: string;
}

export interface MistakeItem {
  id: string;
  module: SkillKey | 'grammar';
  source: string;
  original: string;
  corrected: string;
  type: string;
  explanation: string;
  explanationBangla: string;
  repaired: boolean;
  createdAt: string;
}

export interface WritingEvaluation {
  overallBand: number;
  criteria: {
    taskAchievement: { score: number; label: string; feedback: string };
    coherence: { score: number; feedback: string };
    lexical: { score: number; feedback: string };
    grammar: { score: number; feedback: string };
  };
  summaryBangla: string;
  nextFocus: string;
  improvedExcerpt: string;
  mistakes: Array<{
    original: string;
    corrected: string;
    type: string;
    explanation: string;
    explanationBangla: string;
  }>;
}

export interface WritingSubmission {
  id: string;
  taskType: 'Task 1' | 'Task 2';
  prompt: string;
  essay: string;
  wordCount: number;
  createdAt: string;
  evaluation: WritingEvaluation;
}

export interface SpeakingEvaluation {
  overallBand: number;
  criteria: {
    fluency: { score: number; feedback: string };
    lexical: { score: number; feedback: string };
    grammar: { score: number; feedback: string };
    pronunciation: { score: number; feedback: string };
  };
  summaryBangla: string;
  followUpQuestion: string;
  sampleBand8Response: string;
  mistakes: Array<{
    original: string;
    corrected: string;
    type: string;
    explanation: string;
    explanationBangla: string;
  }>;
}

export interface SpeakingSubmission {
  id: string;
  part: 'Part 1' | 'Part 2' | 'Part 3';
  question: string;
  transcript: string;
  durationSec: number;
  createdAt: string;
  evaluation: SpeakingEvaluation;
}

export interface BookChapter {
  title: string;
  sentences: Array<{
    en: string;
    bn: string;
  }>;
}

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  collection: 'Roadmap Originals' | 'English Classics' | 'Admin Uploads';
  level: DifficultyLevel;
  cefr: CefrLevel;
  category: 'book' | 'pdf' | 'article' | 'listening' | 'reading' | 'vocab' | 'note';
  genre: string;
  lengthLabel: string;
  chaptersCount: number;
  coverImage?: string;
  pdfUrl?: string;
  accentBg: string;
  accentInk: string;
  summary: string;
  summaryBangla: string;
  published?: boolean;
  viewsCount?: number;
  chapters: BookChapter[];
}

export interface SavedWordEntry {
  id: string;
  userId: string;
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
  createdAt?: string;
}

export interface BookmarkEntry {
  id: string;
  userId: string;
  kind: 'page' | 'word' | 'material';
  refId: string;
  title: string;
  subtitle: string;
  createdAt?: string;
}

export interface ReadingProgressEntry {
  userId: string;
  bookId: string;
  bookTitle: string;
  lastChapterIdx: number;
  percent: number;
  updatedAt?: string;
}

export interface CloudMockQuestion {
  id: string;
  section: string;
  prompt: string;
  type: 'mcq' | 'short' | 'tfng';
  options?: string[];
}

export interface CloudMockTest {
  id: string;
  title: string;
  module: 'listening' | 'reading' | 'writing' | 'speaking' | 'full';
  level: DifficultyLevel;
  durationMin: number;
  published: boolean;
  description: string;
  passage?: string;
  transcript?: string;
  questions: CloudMockQuestion[];
  attemptsCount?: number;
}

export interface CloudMockAnswerKey {
  testId: string;
  answers: Record<string, string>;
  explanations: Record<string, { en: string; bn: string }>;
}

export interface CloudMockAttempt {
  id: string;
  userId: string;
  testId: string;
  testTitle: string;
  module: string;
  level: string;
  status: 'in_progress' | 'submitted';
  answers: Record<string, string>;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  estimatedBand: number;
  sectionBreakdown: Record<string, { correct: number; total: number }>;
  weakAreas: string[];
  startedAt: string;
  submittedAt?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  targetType: 'all' | 'user' | 'material';
  targetUserId?: string;
  linkRoute?: RouteId;
  read?: boolean;
  createdAt: string;
}

export interface PracticeQuestion {
  id: string;
  prompt: string;
  type:
    | 'Multiple Choice'
    | 'Matching Headings'
    | 'Matching Information'
    | 'Sentence Completion'
    | 'Summary Completion'
    | 'Note Completion'
    | 'Form Completion'
    | 'Short Answer'
    | 'True / False / Not Given'
    | 'Yes / No / Not Given';
  options?: string[];
  answer: string;
  clueQuote: string;
  explanation: string;
  explanationBangla: string;
  distractorNoteBangla?: string;
  grammarRuleBangla?: string;
  exampleEn?: string;
  exampleBn?: string;
  track?: IeltsTrack;
  cefr?: CefrLevel;
}

export interface VocabNote {
  word: string;
  bangla: string;
  meaning: string;
}

export interface ReadingSet {
  id: string;
  title: string;
  level: 'Foundation' | 'Intermediate' | 'IELTS Level';
  cefr?: CefrLevel;
  topic?: string;
  questionType: PracticeQuestion['type'];
  durationMin: number;
  passage: string[];
  questions: PracticeQuestion[];
  vocabNotes?: VocabNote[];
  grammarNote?: string;
  source?: 'curated' | 'cloud';
}

export interface ListeningTranscriptLine {
  speaker: string;
  time: string;
  text: string;
  isClue?: boolean;
  questionId?: string;
}

export interface ListeningSet {
  id: string;
  title: string;
  level: 'Foundation' | 'Intermediate' | 'IELTS Level';
  cefr: CefrLevel;
  category: string;
  durationLabel: string;
  accent?: ListeningAccent;
  audioUrl?: string;
  pronunciationNote?: string;
  questionType: PracticeQuestion['type'];
  transcript: ListeningTranscriptLine[];
  questions: PracticeQuestion[];
  source?: 'curated' | 'cloud';
}

export interface QuestionBankItem {
  id: string;
  module: 'reading' | 'listening' | 'writing' | 'speaking' | 'grammar' | 'vocabulary';
  title: string;
  cefr: CefrLevel;
  topic: string;
  difficulty: DifficultyLevel;
  questionType: PracticeQuestion['type'];
  durationMin: number;
  passage?: string;
  transcript?: string;
  audioUrl?: string;
  accent?: ListeningAccent;
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
  explanationBangla: string;
  vocabNotes?: VocabNote[];
  grammarNote?: string;
  track?: string;
  provenance?: 'original_curated' | 'ai_generated' | 'admin_import';
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ModelAnswerItem {
  id: string;
  category:
    | 'Academic Task 1'
    | 'Academic Task 2'
    | 'Speaking Part 2'
    | 'Speaking Part 3'
    | 'Reading Breakdown'
    | 'Listening Breakdown';
  cefr: CefrLevel;
  bandTarget: string;
  title: string;
  prompt: string;
  response: string;
  vocabHighlights: VocabNote[];
  collocations: string[];
  cohesiveDevices: string[];
  grammarNotes: string[];
  summaryBangla: string;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GrammarDiagnosticIssue {
  original: string;
  corrected: string;
  type: string;
  category?: GrammarDiagnosticCategory;
  ruleName?: string;
  explanation: string;
  explanationBangla: string;
  extraExamples?: Array<{ en: string; bn: string }>;
  practiceQuiz?: {
    question: string;
    options: string[];
    answer: string;
  };
}

export interface CambridgeBook {
  number: number;
  title: string;
  year: number;
  toneBg: string;
  toneInk: string;
  tests: Array<{
    testNo: number;
    readingTypes: string[];
    listeningTypes: string[];
    writingTask2: string;
    speakingPart2: string;
  }>;
}

export interface VocabItem {
  id: string;
  word: string;
  pos: string;
  bangla: string;
  module: SkillKey;
  definition: string;
  example: string;
  synonym: string;
  cambridgeCount: number;
  transcriptHits: number;
  readingHits: number;
  answerHits: number;
  contextNote: string;
  contextTitle: string;
}

export interface GrammarTopic {
  id: string;
  category: 'Basic Grammar' | 'Tenses' | 'Sentences & Connectors' | 'Modals & Word Forms' | 'IELTS Writing Grammar';
  title: string;
  titleBangla: string;
  durationLabel: string;
  summary: string;
  rules: Array<{ rule: string; example: string; bangla: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    answer: string;
    explanation: string;
  }>;
}

export interface HomeworkTask {
  id: string;
  module: SkillKey | 'vocabulary';
  title: string;
  detail: string;
  targetMin: number;
  completed: boolean;
  route: RouteId;
  group: 'daily' | 'weekly';
}

export interface CommunityPost {
  id: string;
  authorId?: string;
  author: string;
  initials: string;
  avatarTint: string;
  kind: 'Text' | 'Photo' | 'Voice' | 'Tip';
  title: string;
  body: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
  savedByMe?: boolean;
  durationLabel?: string;
  comments: Array<{ id: string; author: string; text: string; createdAt: string }>;
}

export interface SpeakingRoom {
  id: string;
  hostId?: string;
  title: string;
  host: string;
  level: DifficultyLevel;
  topic: string;
  participants: number;
  maxParticipants: number;
  joined?: boolean;
}

export interface RoadmapRecommendation {
  module: string;
  title: string;
  reasonBangla: string;
  durationMin: number;
  route: RouteId;
}

export interface HighlightEntry {
  id?: string;
  bookId: string;
  bookTitle?: string;
  chapterIdx: number;
  sentenceIdx: number;
  color: 'amber' | 'sage' | 'sky';
  text: string;
  bn: string;
}

export interface LearnerState {
  studentName: string;
  targetBand: number;
  streakDays: number;
  xp: number;
  languageHint: 'en-bn' | 'en';
  diagnosticComplete: number;
  skillBands: Record<SkillKey, number>;
  bandHistory: Record<SkillKey, BandPoint[]>;
  completedReadingIds: string[];
  completedListeningIds: string[];
  completedGrammarIds: string[];
  savedVocabIds: string[];
  homework: HomeworkTask[];
  writingSubmissions: WritingSubmission[];
  speakingSubmissions: SpeakingSubmission[];
  mistakes: MistakeItem[];
  highlights: HighlightEntry[];
  communityPosts: CommunityPost[];
  speakingRooms: SpeakingRoom[];
  roadmapHeadline: string;
  roadmapAdviceBangla: string;
  roadmapTasks: RoadmapRecommendation[];
  activeStudyDays: number[];
}
