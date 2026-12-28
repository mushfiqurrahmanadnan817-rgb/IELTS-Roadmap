import type {
  CefrLevel,
  ListeningSet,
  ModelAnswerItem,
  QuestionBankItem,
  ReadingSet,
  RouteId,
} from '../types/ielts';

export interface CefrSyllabusItem {
  level: CefrLevel;
  category: string;
  bandRange: string;
  minBandForEntry: number;
  summary: string;
  summaryBangla: string;
  coreSkills: string[];
  promotionCriteria: string[];
  recommendedRoutes: Array<{ label: string; route: RouteId }>;
}

export const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'B2+', 'C1', 'C2'];

export const CEFR_SYLLABUS: CefrSyllabusItem[] = [
  {
    level: 'A1',
    category: 'Beginner',
    bandRange: 'Band 2.0 – 3.0',
    minBandForEntry: 0,
    summary: 'Master everyday phrases, core sentence word order, basic tenses, and essential high-frequency vocabulary.',
    summaryBangla: 'দৈনন্দিন বাক্য, মৌলিক শব্দক্রম, সাধারণ কাল (Tense) এবং প্রয়োজনীয় শব্দভান্ডার আয়ত্ত করুন।',
    coreSkills: [
      'Introduce yourself, family, hometown, and daily routine',
      'Read short notices, schedules, and simple personal messages',
      'Recognise numbers, times, prices, and spelled names in slow audio',
      'Write simple present and past sentences with accurate articles',
    ],
    promotionCriteria: [
      'Score 75%+ on at least two A1 Reading and Listening drills',
      'Complete Basic Sentence Structure and Present Simple grammar modules',
    ],
    recommendedRoutes: [
      { label: 'Grammar Foundation', route: 'grammar' },
      { label: 'Vocabulary Deck', route: 'vocabulary' },
      { label: 'Pronunciation Drills', route: 'pronunciation' },
    ],
  },
  {
    level: 'A2',
    category: 'Elementary',
    bandRange: 'Band 3.5 – 4.0',
    minBandForEntry: 3.5,
    summary: 'Build comfortable communication about routine topics, past experiences, future plans, and short dialogues.',
    summaryBangla: 'অতীতের অভিজ্ঞতা, ভবিষ্যৎ পরিকল্পনা এবং দৈনন্দিন কথোপকথনে সাবলীলতা গড়ে তুলুন।',
    coreSkills: [
      'Handle simple comparisons, requests, and short telephone exchanges',
      'Follow clear everyday announcements and directions',
      'Read short factual articles and extract specific details',
      'Write linked paragraphs using and, but, because, and so',
    ],
    promotionCriteria: [
      'Score 75%+ on A2 Listening and Reading drills',
      'Demonstrate accurate past simple vs present continuous usage',
    ],
    recommendedRoutes: [
      { label: 'Reading Practice', route: 'reading' },
      { label: 'Listening Practice', route: 'listening' },
      { label: 'Phrasal Verbs', route: 'phrasal-verbs' },
    ],
  },
  {
    level: 'B1',
    category: 'Intermediate',
    bandRange: 'Band 4.5 – 5.5',
    minBandForEntry: 4.5,
    summary: 'Transition into structured paragraphs, clear opinions, paraphrases, and real IELTS Part 1–2 fluency.',
    summaryBangla: 'গোছানো অনুচ্ছেদ, স্পষ্ট মতামত, প্যারাফ্রেজিং এবং IELTS পার্ট ১–২ বলার দক্ষতা অর্জন করুন।',
    coreSkills: [
      'Understand main ideas in academic and workplace conversations',
      'Use present perfect, first/second conditionals, and passive voice accurately',
      'Distinguish facts from opinions in medium-length passages',
      'Speak for 1–2 minutes on familiar experiences with linking phrases',
    ],
    promotionCriteria: [
      'Average Band 5.5+ across Reading, Listening, Writing, and Speaking',
      'Repair at least 5 logged grammar mistakes in Mistakes & Repairs',
    ],
    recommendedRoutes: [
      { label: 'Writing Coach', route: 'writing' },
      { label: 'Speaking Lab', route: 'speaking' },
      { label: 'Grammar Checker', route: 'grammar-checker' },
    ],
  },
  {
    level: 'B2',
    category: 'Upper-Intermediate',
    bandRange: 'Band 6.0 – 6.5',
    minBandForEntry: 6.0,
    summary: 'Develop strong argument structure, academic paraphrase recognition, and confident timed test performance.',
    summaryBangla: 'যুক্তিপূর্ণ রচনা কাঠামো, অ্যাকাডেমিক প্যারাফ্রেজ শনাক্তকরণ এবং সময় মেনে পরীক্ষায় দক্ষ হন।',
    coreSkills: [
      'Evaluate arguments, identify writer attitude, and handle T/F/NG distractors',
      'Follow multi-speaker university discussions in UK, US, and Australian accents',
      'Write balanced 250+ word essays with clear topic sentences',
      'Use natural collocations and phrasal verbs without forced memorisation',
    ],
    promotionCriteria: [
      'Maintain Band 6.5+ on at least one timed mock test',
      'Complete two evaluated Writing tasks with Task Achievement ≥ 6.5',
    ],
    recommendedRoutes: [
      { label: 'Full Mock Tests', route: 'mocks' },
      { label: 'Idioms & Collocations', route: 'idioms' },
      { label: 'Band Calculator', route: 'band-calculator' },
    ],
  },
  {
    level: 'B2+',
    category: 'Advanced Upper-Intermediate',
    bandRange: 'Band 7.0',
    minBandForEntry: 7.0,
    summary: 'Bridge the crucial Band 6.5 → 7.0 gap with precision grammar, hedging, inference, and nuanced vocabulary.',
    summaryBangla: 'সঠিক গ্রামার, হেজিং (hedging), সূক্ষ্ম বিশ্লেষণ ও উন্নত শব্দচয়নের মাধ্যমে ব্যান্ড ৬.৫ থেকে ৭.০-এ উন্নীত হন।',
    coreSkills: [
      'Produce complex relative, participle, and concessive clauses reliably',
      'Identify subtle Yes/No/Not Given bias and paraphrased headings under pressure',
      'Use academic hedging (appears to, arguably, to a large extent) naturally',
      'Respond fluently to abstract Part 3 follow-up questions with examples',
    ],
    promotionCriteria: [
      'Score Band 7.0+ in Reading and Listening mocks',
      'Demonstrate fewer than 3 recurring grammar errors per essay',
    ],
    recommendedRoutes: [
      { label: 'Model Answers (8.5–9)', route: 'model-answers' },
      { label: 'Mistakes & Repairs', route: 'mistakes' },
      { label: 'Reading Practice', route: 'reading' },
    ],
  },
  {
    level: 'C1',
    category: 'Advanced',
    bandRange: 'Band 7.5 – 8.0',
    minBandForEntry: 7.5,
    summary: 'Master sophisticated academic discourse, near-error-free complex syntax, and spontaneous idiomatic control.',
    summaryBangla: 'উচ্চতর অ্যাকাডেমিক ভাষা, প্রায় নির্ভুল জটিল বাক্যগঠন এবং স্বতঃস্ফূর্ত ও স্বাভাবিক প্রকাশভঙ্গি আয়ত্ত করুন।',
    coreSkills: [
      'Parse dense scientific, historical, and policy texts without losing nuance',
      'Track implicit stance, irony, and speaker concessions in rapid lectures',
      'Deploy inversion, cleft sentences, and nominalisation tastefully',
      'Achieve sustained Band 7.5–8.0 cohesion without mechanical linkers',
    ],
    promotionCriteria: [
      'Average Band 8.0+ across evaluated skills and timed mocks',
      'Complete at least 3 Band 8.5–9 model answer deconstructions',
    ],
    recommendedRoutes: [
      { label: 'Model Answers (8.5–9)', route: 'model-answers' },
      { label: 'Writing Coach', route: 'writing' },
      { label: 'Speaking Lab', route: 'speaking' },
    ],
  },
  {
    level: 'C2',
    category: 'Proficiency',
    bandRange: 'Band 8.5 – 9.0',
    minBandForEntry: 8.5,
    summary: 'Refine near-native precision, register mastery, idiomatic elegance, and consistent Band 8.5–9.0 execution.',
    summaryBangla: 'প্রায় নেটিভ মানের নির্ভুলতা, স্টাইল, স্বাভাবিক ইডিয়ম এবং ধারাবাহিকভাবে ব্যান্ড ৮.৫–৯.০ মান নিশ্চিত করুন।',
    coreSkills: [
      'Synthesise conflicting viewpoints with surgical lexical precision',
      'Write effortless, publication-grade essays indistinguishable from expert writers',
      'Speak effortlessly with subtle intonation, rhythm, and zero hesitation filler',
      'Catch micro-level register shifts and collocation errors independently',
    ],
    promotionCriteria: [
      'Maintain Band 8.5+ across two full mock examinations',
    ],
    recommendedRoutes: [
      { label: 'Full Mock Tests', route: 'mocks' },
      { label: 'Model Answers (8.5–9)', route: 'model-answers' },
      { label: 'Pronunciation Drills', route: 'pronunciation' },
    ],
  },
];

export interface PronunciationDrill {
  id: string;
  category: 'Minimal Pairs' | 'Word Stress' | 'Silent Letters' | 'Connected Speech' | 'Intonation';
  title: string;
  cefr: CefrLevel;
  focusSound: string;
  items: Array<{
    target: string;
    contrast?: string;
    ipa: string;
    example: string;
    tipBangla: string;
  }>;
  quiz: {
    question: string;
    options: string[];
    answer: string;
    explanationBangla: string;
  };
}

export const PRONUNCIATION_DRILLS: PronunciationDrill[] = [
  {
    id: 'pr_minimal_i',
    category: 'Minimal Pairs',
    title: 'Short /ɪ/ vs Long /iː/',
    cefr: 'A2',
    focusSound: '/ɪ/ vs /iː/',
    items: [
      {
        target: 'ship',
        contrast: 'sheep',
        ipa: '/ʃɪp/ — /ʃiːp/',
        example: 'The big ship carried fifty white sheep.',
        tipBangla: 'ship উচ্চারণে দ্রুত ও হালকা “ই”; sheep উচ্চারণে ঠোঁট একটু প্রসারিত করে দীর্ঘ “ঈ” বলুন।',
      },
      {
        target: 'live',
        contrast: 'leave',
        ipa: '/lɪv/ — /liːv/',
        example: 'I live near the station and leave at eight.',
        tipBangla: 'live (থাকা) সংক্ষিপ্ত, আর leave (চলে যাওয়া) দীর্ঘ স্বর।',
      },
      {
        target: 'bit',
        contrast: 'beat',
        ipa: '/bɪt/ — /biːt/',
        example: 'Wait a bit until we beat the traffic.',
        tipBangla: 'স্পিকিং পরীক্ষায় শব্দের দৈর্ঘ্য না মানলে অর্থ বদলে যেতে পারে।',
      },
    ],
    quiz: {
      question: 'Which word contains the long /iː/ vowel sound?',
      options: ['sit', 'seat', 'fit', 'pill'],
      answer: 'seat',
      explanationBangla: 'seat (/siːt/) শব্দে দীর্ঘ ঈ-ধ্বনি আছে, বাকিগুলোতে সংক্ষিপ্ত /ɪ/।',
    },
  },
  {
    id: 'pr_minimal_th',
    category: 'Minimal Pairs',
    title: 'Dental /θ/ and /ð/ vs /t/, /d/, /s/',
    cefr: 'B1',
    focusSound: '/θ/ & /ð/',
    items: [
      {
        target: 'think',
        contrast: 'sink',
        ipa: '/θɪŋk/ — /sɪŋk/',
        example: 'I think the kitchen sink is leaking.',
        tipBangla: 'জিহ্বার ডগা দুই দাঁতের মাঝে আলতো রেখে বাতাস ছাড়ুন—স-এর মতো নয়, হালকা থ-এর মতো।',
      },
      {
        target: 'three',
        contrast: 'tree',
        ipa: '/θriː/ — /triː/',
        example: 'Three birds sat on the old tree.',
        tipBangla: 'বাংলাদেশি শিক্ষার্থীদের সাধারণ ভুল হলো three-কে tree বলা; জিহ্বা সামনে রেখে শুরু করুন।',
      },
      {
        target: 'they',
        contrast: 'day',
        ipa: '/ðeɪ/ — /deɪ/',
        example: 'They arrive early every day.',
        tipBangla: 'they-তে গলায় কম্পনসহ (voiced) নরম দ/ধ-এর মাঝামাঝি ধ্বনি হয়।',
      },
    ],
    quiz: {
      question: 'Which word begins with the voiced /ð/ sound?',
      options: ['thank', 'thin', 'though', 'thumb'],
      answer: 'though',
      explanationBangla: 'though (/ðoʊ/) শব্দে কম্পনযুক্ত /ð/ ধ্বনি ব্যবহৃত হয়।',
    },
  },
  {
    id: 'pr_word_stress',
    category: 'Word Stress',
    title: 'Academic Noun vs Verb Stress Shifts',
    cefr: 'B2',
    focusSound: 'Primary Stress (ˈ)',
    items: [
      {
        target: 'REcord (noun) vs reCORD (verb)',
        ipa: '/ˈrek.ɔːd/ — /rɪˈkɔːd/',
        example: 'Please reCORD your voice and keep the REcord.',
        tipBangla: 'Noun হলে প্রথম syllable-এ জোর (REcord), Verb হলে দ্বিতীয় syllable-এ জোর (reCORD)।',
      },
      {
        target: 'INcrease (noun) vs inCREASE (verb)',
        ipa: '/ˈɪŋ.kriːs/ — /ɪnˈkriːs/',
        example: 'Prices inCREASE, causing an INcrease in complaints.',
        tipBangla: 'IELTS Task 1 ও Speaking-এ এটি খুবই কার্যকর পার্থক্য।',
      },
      {
        target: 'deVELopment / eCONomy / photoGRAPHic',
        ipa: '/dɪˈvel.əp.mənt/ · /ɪˈkɒn.ə.mi/',
        example: 'Sustainable deVELopment boosts the national eCONomy.',
        tipBangla: 'যেই syllable-এ চাপ নেই, সেটি হালকা ও সংক্ষিপ্ত schwa (/ə/) হিসেবে উচ্চারিত হয়।',
      },
    ],
    quiz: {
      question: 'Where does the primary stress fall in the VERB "to present"?',
      options: ['PRE-sent', 'pre-SENT', 'Equal stress on both'],
      answer: 'pre-SENT',
      explanationBangla: 'Verb হিসেবে present বললে দ্বিতীয় অংশে (pre-SENT) জোর পড়ে।',
    },
  },
  {
    id: 'pr_silent',
    category: 'Silent Letters',
    title: 'High-Frequency IELTS Silent Letters',
    cefr: 'B1',
    focusSound: 'Silent k, b, w, g, t, l',
    items: [
      {
        target: 'subtle / debt / doubt',
        ipa: '/ˈsʌt.əl/ · /det/ · /daʊt/',
        example: 'There is a subtle link between public debt and doubt.',
        tipBangla: 'এই শব্দগুলোতে “b” সম্পূর্ণ অনুচ্চারিত থাকে।',
      },
      {
        target: 'listen / fasten / castle / often',
        ipa: '/ˈlɪs.ən/ · /ˈkɑː.səl/',
        example: 'Listen carefully inside the quiet castle.',
        tipBangla: '“t” উচ্চারণ করবেন না—lis-en, cas-el বলুন।',
      },
      {
        target: 'foreign / campaign / align',
        ipa: '/ˈfɒr.ən/ · /kæmˈpeɪn/',
        example: 'A foreign trade campaign will align local policies.',
        tipBangla: '“g” এখানে উচ্চারিত হয় না।',
      },
    ],
    quiz: {
      question: 'Which letter is silent in the academic word "subtle"?',
      options: ['s', 'u', 'b', 'l'],
      answer: 'b',
      explanationBangla: 'subtle-এর সঠিক উচ্চারণ /ˈsʌt.əl/—এখানে b অনুচ্চারিত।',
    },
  },
  {
    id: 'pr_connected',
    category: 'Connected Speech',
    title: 'Linking & Weak Forms for Listening Fluency',
    cefr: 'B2+',
    focusSound: 'Catenation & Schwa',
    items: [
      {
        target: 'check it out → che-ki-tout',
        ipa: '/tʃek ɪt aʊt/',
        example: 'I will check it out before the deadline.',
        tipBangla: 'দ্রুত ইংরেজিতে শব্দের শেষ consonant পরের vowel-এর সাথে জুড়ে যায়। Listening-এ এটি বোঝা জরুরি।',
      },
      {
        target: 'going to → gonna / want to → wanna (informal)',
        ipa: '/ˈɡɒn.ə/ · /ˈwɒn.ə/',
        example: 'They are going to discuss housing next week.',
        tipBangla: 'Listening পার্ট ১–২-এ বক্তারা এভাবে সংক্ষিপ্ত করে বলেন, তবে Writing-এ কখনো সংক্ষিপ্ত লিখবেন না।',
      },
      {
        target: 'an hour / end of an era',
        ipa: '/æn ˈaʊə/ · /end əv ən ˈɪə.rə/',
        example: 'It marked the end of an era in public transport.',
        tipBangla: 'of /əv/, an /ən/ দুর্বল স্বরে (schwa) উচ্চারিত হয়।',
      },
    ],
    quiz: {
      question: 'Why do learners often miss phrases like "a cup of tea" in native audio?',
      options: [
        'Because "of" is reduced to a weak /ə/ sound and linked smoothly',
        'Because speakers pause after every word',
        'Because nouns are completely dropped',
      ],
      answer: 'Because "of" is reduced to a weak /ə/ sound and linked smoothly',
      explanationBangla: 'Native স্পিকাররা function word-গুলো (of, to, an) দুর্বল /ə/ ধ্বনিতে জুড়ে উচ্চারণ করেন।',
    },
  },
  {
    id: 'pr_intonation',
    category: 'Intonation',
    title: 'Rising vs Falling Intonation in Part 3',
    cefr: 'C1',
    focusSound: 'Pitch Contour (↗ / ↘)',
    items: [
      {
        target: 'Falling (↘) for statements & certainty',
        ipa: 'That is the MAIN reason. ↘',
        example: 'Public transit is undeniably more sustainable. ↘',
        tipBangla: 'বাক্যের শেষে স্বর নিচে নামালে আপনি আত্মবিশ্বাসী শোনাবেন।',
      },
      {
        target: 'Rising (↗) for lists & continuation',
        ipa: 'Health ↗, housing ↗, and education ↘.',
        example: 'Cities need cleaner air ↗, safer roads ↗, and greener parks ↘.',
        tipBangla: 'তালিকার শেষটির আগে স্বর উঁচু রেখে শেষটি নিচে নামালে শ্রোতা সহজে অনুসরণ করতে পারে।',
      },
    ],
    quiz: {
      question: 'When finishing a clear opinion statement in IELTS Speaking Part 3, which intonation sounds most confident?',
      options: ['Falling intonation at the end', 'Sharp rising intonation on every word', 'Monotone flat pitch'],
      answer: 'Falling intonation at the end',
      explanationBangla: 'মতামত শেষে স্বর নিচে নামানো (falling intonation) স্পষ্টতা ও আত্মবিশ্বাস প্রকাশ করে।',
    },
  },
];

export interface PhrasalVerbItem {
  id: string;
  verb: string;
  cefr: CefrLevel;
  category: 'Academic' | 'Daily' | 'Work' | 'IELTS Speaking';
  meaning: string;
  bangla: string;
  example: string;
  exampleBangla: string;
  formalAlternative: string;
}

export const PHRASAL_VERBS: PhrasalVerbItem[] = [
  {
    id: 'pv_carry_out',
    verb: 'carry out',
    cefr: 'B2',
    category: 'Academic',
    meaning: 'conduct or perform a study, survey, or experiment',
    bangla: 'সম্পাদন করা / পরিচালনা করা',
    example: 'Researchers carried out a longitudinal survey across twelve districts.',
    exampleBangla: 'গবেষকরা বারোটি জেলায় একটি দীর্ঘমেয়াদি জরিপ পরিচালনা করেছিলেন।',
    formalAlternative: 'conduct',
  },
  {
    id: 'pv_account_for',
    verb: 'account for',
    cefr: 'B2+',
    category: 'Academic',
    meaning: 'form a specific percentage or explain the reason for',
    bangla: 'হিসেবে গণ্য হওয়া / ব্যাখ্যা করা',
    example: 'Renewable sources accounted for nearly 38% of total electricity in 2024.',
    exampleBangla: '২০২৪ সালে নবায়নযোগ্য উৎস মোট বিদ্যুতের প্রায় ৩৮% অংশ গঠন করেছিল।',
    formalAlternative: 'comprise / explain',
  },
  {
    id: 'pv_point_out',
    verb: 'point out',
    cefr: 'B1',
    category: 'Academic',
    meaning: 'draw attention to a specific fact or issue',
    bangla: 'উল্লেখ করা / দৃষ্টি আকর্ষণ করা',
    example: 'Critics point out that rapid urbanisation strains drainage networks.',
    exampleBangla: 'সমালোচকরা উল্লেখ করেন যে দ্রুত নগরায়ণ নিষ্কাশন ব্যবস্থার ওপর চাপ সৃষ্টি করে।',
    formalAlternative: 'highlight / indicate',
  },
  {
    id: 'pv_phase_out',
    verb: 'phase out',
    cefr: 'C1',
    category: 'Academic',
    meaning: 'gradually stop using or producing something',
    bangla: 'ধাপে ধাপে বন্ধ করা',
    example: 'Several governments plan to phase out single-use plastics by 2030.',
    exampleBangla: 'বেশ কয়েকটি সরকার ২০৩০ সালের মধ্যে একবার ব্যবহারযোগ্য প্লাস্টিক ধাপে ধাপে বন্ধ করার পরিকল্পনা করছে।',
    formalAlternative: 'discontinue gradually',
  },
  {
    id: 'pv_cut_down_on',
    verb: 'cut down on',
    cefr: 'B1',
    category: 'Daily',
    meaning: 'reduce the amount or frequency of something',
    bangla: 'কমিয়ে আনা',
    example: 'I am trying to cut down on late-night scrolling before exams.',
    exampleBangla: 'পরীক্ষার আগে আমি গভীর রাতে ফোন স্ক্রল করা কমিয়ে আনার চেষ্টা করছি।',
    formalAlternative: 'reduce',
  },
  {
    id: 'pv_pick_up',
    verb: 'pick up',
    cefr: 'A2',
    category: 'Daily',
    meaning: 'learn naturally through exposure, or collect someone',
    bangla: 'সহজেই শিখে ফেলা / তুলে নেওয়া',
    example: 'Children often pick up natural pronunciation just by listening.',
    exampleBangla: 'শিশুরা প্রায়ই শুধু শুনেই স্বাভাবিক উচ্চারণ শিখে ফেলে।',
    formalAlternative: 'acquire',
  },
  {
    id: 'pv_put_off',
    verb: 'put off',
    cefr: 'B1',
    category: 'Work',
    meaning: 'postpone or delay something to a later time',
    bangla: 'স্থগিত করা / পিছিয়ে দেওয়া',
    example: 'The committee decided to put off the budget vote until Monday.',
    exampleBangla: 'কমিটি বাজেট ভোট সোমবার পর্যন্ত পিছিয়ে দেওয়ার সিদ্ধান্ত নিয়েছে।',
    formalAlternative: 'postpone / defer',
  },
  {
    id: 'pv_step_up',
    verb: 'step up',
    cefr: 'B2+',
    category: 'Work',
    meaning: 'increase effort, action, or responsibility',
    bangla: 'উদ্যোগ বা গতি বাড়ানো',
    example: 'Local authorities must step up enforcement of noise regulations.',
    exampleBangla: 'স্থানীয় কর্তৃপক্ষকে শব্দদূষণ বিধিমালা প্রয়োগ আরও জোরদার করতে হবে।',
    formalAlternative: 'intensify',
  },
  {
    id: 'pv_catch_up_with',
    verb: 'catch up with',
    cefr: 'B2',
    category: 'IELTS Speaking',
    meaning: 'meet a friend to share recent news, or reach the same standard',
    bangla: 'খোঁজখবর নেওয়া / সমতালে আসা',
    example: 'On Fridays, I love catching up with old classmates over tea.',
    exampleBangla: 'শুক্রবারে পুরোনো সহপাঠীদের সাথে চা খেতে খেতে গল্প করতে আমার ভালো লাগে।',
    formalAlternative: 'reconnect with',
  },
  {
    id: 'pv_look_back_on',
    verb: 'look back on',
    cefr: 'B2+',
    category: 'IELTS Speaking',
    meaning: 'reflect on past events or memories',
    bangla: 'অতীতের দিকে ফিরে তাকানো',
    example: 'When I look back on my school days, those debate competitions stand out.',
    exampleBangla: 'আমি যখন স্কুল জীবনের দিকে ফিরে তাকাই, ওই বিতর্ক প্রতিযোগিতাগুলোর কথা সবচেয়ে বেশি মনে পড়ে।',
    formalAlternative: 'reflect upon',
  },
  {
    id: 'pv_end_up',
    verb: 'end up',
    cefr: 'B1',
    category: 'IELTS Speaking',
    meaning: 'eventually reach a situation that was not originally planned',
    bangla: 'অবশেষে (কোনো অবস্থায়) পৌঁছানো',
    example: 'We missed the express train and ended up taking an overnight bus.',
    exampleBangla: 'আমরা এক্সপ্রেস ট্রেনটি মিস করে অবশেষে রাতের বাসে উঠেছিলাম।',
    formalAlternative: 'eventually become',
  },
  {
    id: 'pv_bring_about',
    verb: 'bring about',
    cefr: 'C1',
    category: 'Academic',
    meaning: 'cause a significant change or result',
    bangla: 'ঘটানো / পরিবর্তন আনা',
    example: 'Digital banking brought about a measurable shift in rural savings.',
    exampleBangla: 'ডিজিটাল ব্যাংকিং গ্রামীণ সঞ্চয়ে একটি লক্ষণীয় পরিবর্তন এনেছে।',
    formalAlternative: 'generate / induce',
  },
];

export interface IdiomCollocationItem {
  id: string;
  phrase: string;
  kind: 'Academic Collocation' | 'Natural Idiom' | 'Cohesion Phrase';
  cefr: CefrLevel;
  register: 'Formal' | 'Neutral' | 'Informal';
  meaning: string;
  bangla: string;
  example: string;
  exampleBangla: string;
  usageWarning: string;
}

export const IDIOMS_COLLOCATIONS: IdiomCollocationItem[] = [
  {
    id: 'id_mitigate_impact',
    phrase: 'mitigate the adverse impact',
    kind: 'Academic Collocation',
    cefr: 'C1',
    register: 'Formal',
    meaning: 'reduce the negative consequences of a problem',
    bangla: 'নেতিবাচক প্রভাব প্রশমন করা বা কমানো',
    example: 'Mangrove restoration helps mitigate the adverse impact of cyclones.',
    exampleBangla: 'ম্যানগ্রোভ বন পুনরুদ্ধার ঘূর্ণিঝড়ের নেতিবাচক প্রভাব কমাতে সাহায্য করে।',
    usageWarning: 'Ideal for IELTS Writing Task 2 environment, policy, and health essays.',
  },
  {
    id: 'id_pose_threat',
    phrase: 'pose a serious threat to',
    kind: 'Academic Collocation',
    cefr: 'B2+',
    register: 'Formal',
    meaning: 'create a major danger for someone or something',
    bangla: 'গুরুতর হুমকি সৃষ্টি করা',
    example: 'Untreated industrial waste poses a serious threat to river ecosystems.',
    exampleBangla: 'অপরিশোধিত শিল্পবর্জ্য নদীর বাস্তুতন্ত্রের জন্য গুরুতর হুমকি সৃষ্টি করে।',
    usageWarning: 'Avoid saying "make a threat"; always collocate with "pose".',
  },
  {
    id: 'id_bridge_gap',
    phrase: 'bridge the gap between',
    kind: 'Academic Collocation',
    cefr: 'B2+',
    register: 'Neutral',
    meaning: 'reduce the difference or divide between two groups',
    bangla: 'দুটি পক্ষের মধ্যকার ব্যবধান কমানো',
    example: 'Vocational scholarships can bridge the gap between university and employment.',
    exampleBangla: 'কারিগরি বৃত্তি বিশ্ববিদ্যালয় ও কর্মসংস্থানের মধ্যকার ব্যবধান কমাতে পারে।',
    usageWarning: 'Works cleanly in both Academic Task 2 and Speaking Part 3.',
  },
  {
    id: 'id_play_pivotal_role',
    phrase: 'play a pivotal role in',
    kind: 'Academic Collocation',
    cefr: 'C1',
    register: 'Formal',
    meaning: 'be critically important in shaping an outcome',
    bangla: 'গুরুত্বপূর্ণ বা নির্ধারক ভূমিকা পালন করা',
    example: 'Early literacy programmes play a pivotal role in reducing dropout rates.',
    exampleBangla: 'প্রাথমিক সাক্ষরতা কর্মসূচি ঝরে পড়ার হার কমাতে গুরুত্বপূর্ণ ভূমিকা পালন করে।',
    usageWarning: 'Use sparingly (once per essay) so it sounds natural, not memorised.',
  },
  {
    id: 'id_silver_lining',
    phrase: 'every cloud has a silver lining',
    kind: 'Natural Idiom',
    cefr: 'B2',
    register: 'Informal',
    meaning: 'even difficult situations usually contain something positive',
    bangla: 'প্রতিটি খারাপ পরিস্থিতিতেও ভালো কিছু লুকিয়ে থাকে',
    example: 'Losing that internship pushed me to freelance—every cloud has a silver lining.',
    exampleBangla: 'ইন্টার্নশিপটি হারানোর ফলেই আমি ফ্রিল্যান্সিং শুরু করি—প্রতিটি বিপদেই ভালো দিক থাকে।',
    usageWarning: 'Great for Speaking Parts 1–2; avoid clichés like this in Academic Task 2.',
  },
  {
    id: 'id_once_in_blue_moon',
    phrase: 'once in a blue moon',
    kind: 'Natural Idiom',
    cefr: 'B1',
    register: 'Informal',
    meaning: 'very rarely',
    bangla: 'খুব কদাচিৎ / কালেভদ্রে',
    example: 'Because I study full-time, I only watch movies once in a blue moon.',
    exampleBangla: 'পূর্ণকালীন পড়াশোনার কারণে আমি খুব কমই সিনেমা দেখি।',
    usageWarning: 'Speaking only—use "rarely" or "infrequently" in formal essays.',
  },
  {
    id: 'id_breadth_of_fresh_air',
    phrase: 'a breath of fresh air',
    kind: 'Natural Idiom',
    cefr: 'B2+',
    register: 'Neutral',
    meaning: 'something or someone refreshingly different and pleasant',
    bangla: 'সতেজ ও আনন্দদায়ক নতুন অভিজ্ঞতা',
    example: 'Moving to a quieter campus town felt like a breath of fresh air.',
    exampleBangla: 'নিরিবিলি ক্যাম্পাস শহরে যাওয়াটা ছিল একদম সতেজ নতুন অভিজ্ঞতার মতো।',
    usageWarning: 'Effective in Speaking Part 2 descriptions of places or people.',
  },
  {
    id: 'id_having_said_that',
    phrase: 'Having said that,',
    kind: 'Cohesion Phrase',
    cefr: 'B2+',
    register: 'Neutral',
    meaning: 'despite the point just made; however',
    bangla: 'তা সত্ত্বেও / এ কথা বলার পরও',
    example: 'Online courses offer flexibility. Having said that, they demand strong self-discipline.',
    exampleBangla: 'অনলাইন কোর্স নমনীয়তা দেয়। তা সত্ত্বেও, এর জন্য দৃঢ় আত্মশৃঙ্খলা প্রয়োজন।',
    usageWarning: 'Sounds noticeably more natural than overusing "However" at the start of every sentence.',
  },
  {
    id: 'id_to_large_extent',
    phrase: 'To a large extent,',
    kind: 'Cohesion Phrase',
    cefr: 'B2',
    register: 'Formal',
    meaning: 'mostly or largely (accurate academic hedging)',
    bangla: 'বৃহৎ অর্থে / অনেকটা পরিমাণে',
    example: 'To a large extent, household income shapes access to private tutoring.',
    exampleBangla: 'অনেকটা পরিমাণে, পারিবারিক আয় প্রাইভেট টিউটরিং-এ প্রবেশাধিকার নির্ধারণ করে।',
    usageWarning: 'Strong Band 7–8 alternative to absolute statements like "always".',
  },
  {
    id: 'id_conversely',
    phrase: 'Conversely,',
    kind: 'Cohesion Phrase',
    cefr: 'C1',
    register: 'Formal',
    meaning: 'introducing an opposite or contrasting trend',
    bangla: 'বিপরীতক্রমে',
    example: 'Solar adoption rose sharply in coastal regions. Conversely, coal use fell by 14%.',
    exampleBangla: 'উপকূলীয় অঞ্চলে সৌরশক্তির ব্যবহার দ্রুত বেড়েছে। বিপরীতক্রমে, কয়লার ব্যবহার ১৪% কমেছে।',
    usageWarning: 'High-impact cohesive device for Academic Task 1 comparisons.',
  },
];

export const EXTENDED_READING_SETS: ReadingSet[] = [
  {
    id: 'read_a1_bus',
    title: 'City Bus Timetable Changes',
    level: 'Foundation',
    cefr: 'A1',
    topic: 'Everyday Life',
    questionType: 'Short Answer',
    durationMin: 6,
    passage: [
      'From Monday 5 May, the Route 12 bus will start fifteen minutes earlier. The first bus now leaves Central Market at 6:15 a.m. instead of 6:30 a.m.',
      'During the afternoon, buses arrive every twenty minutes. Passengers with student cards pay half price after 9:00 a.m.',
    ],
    vocabNotes: [
      { word: 'passengers', bangla: 'যাত্রীরা', meaning: 'people travelling on a bus, train, or plane' },
      { word: 'half price', bangla: 'অর্ধেক ভাড়া', meaning: '50% of the normal ticket cost' },
    ],
    grammarNote: 'Use "will + base verb" (will start) for future announcements and schedules.',
    questions: [
      {
        id: 'a1r1',
        type: 'Short Answer',
        prompt: 'What time does the first Route 12 bus leave from 5 May?',
        answer: '6:15 a.m.',
        clueQuote: 'The first bus now leaves Central Market at 6:15 a.m.',
        explanation: 'The text directly gives 6:15 a.m. as the new departure time.',
        explanationBangla: 'নতুন সময়সূচি অনুযায়ী প্রথম বাস সকাল ৬:১৫ মিনিটে ছাড়বে।',
      },
      {
        id: 'a1r2',
        type: 'True / False / Not Given',
        prompt: 'Students get a discount at every hour of the morning.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'FALSE',
        clueQuote: 'Passengers with student cards pay half price after 9:00 a.m.',
        explanation: 'The discount only starts after 9:00 a.m., not at every hour.',
        explanationBangla: 'ছাত্রদের ছাড় কেবল সকাল ৯টার পর পাওয়া যায়, সব সময় নয়।',
      },
    ],
    source: 'curated',
  },
  {
    id: 'read_a2_garden',
    title: 'Rooftop Gardens in Dhaka Apartments',
    level: 'Foundation',
    cefr: 'A2',
    topic: 'Environment',
    questionType: 'Multiple Choice',
    durationMin: 8,
    passage: [
      'More families in dense neighbourhoods are turning concrete rooftops into small vegetable gardens. Using plastic drums and clay pots, residents grow mint, chillies, tomatoes, and herbs without needing extra land.',
      'Beyond fresh food, these green roofs keep the top-floor apartments noticeably cooler during hot April afternoons and give children a peaceful place to learn how plants grow.',
    ],
    vocabNotes: [
      { word: 'dense', bangla: 'ঘনবসতিপূর্ণ', meaning: 'having many buildings or people close together' },
      { word: 'noticeably', bangla: 'লক্ষণীয়ভাবে', meaning: 'in a way that is easy to see or feel' },
    ],
    grammarNote: 'Present continuous "are turning" describes a trend happening right now.',
    questions: [
      {
        id: 'a2r1',
        type: 'Multiple Choice',
        prompt: 'What extra benefit do rooftop gardens provide besides fresh vegetables?',
        options: [
          'They reduce the electricity bill of every flat in the city',
          'They help keep top-floor rooms cooler in hot weather',
          'They replace the need for municipal water supply',
        ],
        answer: 'They help keep top-floor rooms cooler in hot weather',
        clueQuote: 'these green roofs keep the top-floor apartments noticeably cooler during hot April afternoons',
        explanation: 'The passage specifically mentions cooler top-floor apartments in April.',
        explanationBangla: 'সবুজ ছাদ এপ্রিলের গরমে উপরের তলার ঘরগুলো তুলনামূলক ঠান্ডা রাখে।',
      },
    ],
    source: 'curated',
  },
  {
    id: 'read_b2p_sleep',
    title: 'Chronotypes and Academic Productivity',
    level: 'IELTS Level',
    cefr: 'B2+',
    topic: 'Psychology & Study',
    questionType: 'Yes / No / Not Given',
    durationMin: 12,
    passage: [
      'Educational institutions traditionally operate under the implicit assumption that uniform morning schedules reward diligent students equally. Yet decades of circadian research challenge this convention, revealing that adolescents and young adults experience a biological shift that delays peak alertness until late morning.',
      'While early risers readily adapt to 8:00 a.m. lectures, evening chronotypes frequently endure persistent sleep debt—a deficit associated not merely with fatigue, but with impaired working memory and weaker analytical reasoning. Critics of later start times argue that shifting schedules disrupts parents’ commutes and after-school sports; however, pilot programmes across several European secondary schools report measurable gains in attendance and examination scores without undermining community routines.',
    ],
    vocabNotes: [
      { word: 'implicit assumption', bangla: 'পরোক্ষ অনুমান', meaning: 'something taken for granted without being directly stated' },
      { word: 'sleep debt', bangla: 'ঘুমের ঘাটতি', meaning: 'the cumulative effect of not getting enough sleep' },
      { word: 'undermining', bangla: 'দুর্বল করা', meaning: 'gradually weakening something' },
    ],
    grammarNote: 'Concessive structure "While early risers..., evening chronotypes..." creates balanced contrast.',
    questions: [
      {
        id: 'b2pr1',
        type: 'Yes / No / Not Given',
        prompt: 'The author believes uniform 8:00 a.m. school schedules treat all biological body clocks fairly.',
        options: ['YES', 'NO', 'NOT GIVEN'],
        answer: 'NO',
        clueQuote: 'Yet decades of circadian research challenge this convention...',
        explanation: 'The writer contrasts the traditional assumption against circadian evidence that favours early risers over evening types.',
        explanationBangla: 'লেখক দেখিয়েছেন প্রচলিত সকাল ৮টার সময়সূচি সবার জন্য সমান সুবিধাজনক নয়।',
      },
      {
        id: 'b2pr2',
        type: 'Summary Completion',
        prompt: 'Chronic lack of sleep impairs both analytical reasoning and __________ memory.',
        answer: 'working',
        clueQuote: 'impaired working memory and weaker analytical reasoning',
        explanation: 'Direct lexical match: "working memory".',
        explanationBangla: 'ঘুমের ঘাটতি working memory ও বিশ্লেষণমূলক চিন্তাকে ক্ষতিগ্রস্ত করে।',
      },
    ],
    source: 'curated',
  },
  {
    id: 'read_c1_urban_noise',
    title: 'Acoustic Architecture in High-Density Cities',
    level: 'IELTS Level',
    cefr: 'C1',
    topic: 'Urban Design',
    questionType: 'Matching Headings',
    durationMin: 15,
    passage: [
      'A. For much of the twentieth century, municipal planners treated urban noise as an unavoidable by-product of economic vitality. Traffic arterials cut directly through residential quarters, and glass-heavy facades reflected rather than absorbed low-frequency rumble.',
      'B. Contemporary acoustic architects now measure cities not merely by decibel ceilings, but by "soundscape quality"—the ratio of restorative sounds such as rustling leaves or moving water to intrusive mechanical clatter. Replacing smooth asphalt with porous rubberised paving, for instance, can cut tyre-road friction noise by up to five decibels.',
      'C. Nevertheless, retrofitting historic districts remains financially contentious. Quietness frequently commands a real-estate premium, raising concerns that acoustic upgrades may inadvertently accelerate gentrification unless paired with social-housing protections.',
    ],
    vocabNotes: [
      { word: 'unavoidable by-product', bangla: 'অনিবার্য পার্শ্বফল', meaning: 'an inevitable secondary result' },
      { word: 'contentious', bangla: 'বিতর্কিত', meaning: 'likely to cause disagreement or debate' },
      { word: 'gentrification', bangla: 'উচ্চবিত্তায়ন', meaning: 'rising property prices displacing lower-income residents' },
    ],
    grammarNote: 'Use "unless paired with..." as a compact participle conditional clause (Band 8+).',
    questions: [
      {
        id: 'c1r1',
        type: 'Matching Headings',
        prompt: 'Choose the best heading for Paragraph B.',
        options: [
          'Historical neglect of city noise',
          'Shifting from noise limits to intentional sound design',
          'Housing affordability risks of quiet neighbourhoods',
        ],
        answer: 'Shifting from noise limits to intentional sound design',
        clueQuote: 'now measure cities not merely by decibel ceilings, but by "soundscape quality"',
        explanation: 'Paragraph B focuses on designing pleasant soundscapes rather than merely capping decibels.',
        explanationBangla: 'অনুচ্ছেদ B শুধু শব্দের মাত্রা কমানোর বদলে আরামদায়ক soundscape নকশার কথা বলছে।',
      },
      {
        id: 'c1r2',
        type: 'Multiple Choice',
        prompt: 'Why might acoustic improvements create social inequality according to Paragraph C?',
        options: [
          'Porous paving requires residents to move permanently',
          'Quieter areas often become more expensive, pushing out lower-income residents',
          'Water features attract unwanted commercial traffic',
        ],
        answer: 'Quieter areas often become more expensive, pushing out lower-income residents',
        clueQuote: 'Quietness frequently commands a real-estate premium, raising concerns that acoustic upgrades may inadvertently accelerate gentrification',
        explanation: 'Higher property values linked to quiet areas risk displacing existing residents.',
        explanationBangla: 'শান্ত এলাকায় বাড়ির দাম বেড়ে গেলে নিম্নআয়ের মানুষ সরে যেতে বাধ্য হতে পারে।',
      },
    ],
    source: 'curated',
  },
];

export const EXTENDED_LISTENING_SETS: ListeningSet[] = [
  {
    id: 'lis_a2_cafe_us',
    title: 'Ordering at a Campus Coffee Bar',
    level: 'Foundation',
    cefr: 'A2',
    category: 'Everyday Conversation',
    durationLabel: '1:10',
    accent: 'en-US',
    questionType: 'Note Completion',
    pronunciationNote: 'US accent uses a flap /t/ in "water" and "better", sounding slightly like a soft /d/.',
    transcript: [
      { speaker: 'Barista', time: '0:02', text: 'Hi there! Welcome to Maple Bean. What can I get started for you?' },
      { speaker: 'Student', time: '0:08', text: 'Could I have a medium iced latte with oat milk, please? And a blueberry muffin.' },
      { speaker: 'Barista', time: '0:15', text: 'Sure thing. Your total comes to seven dollars forty. Oh, and if you show a student ID, it drops to six sixty-five.', isClue: true, questionId: 'la2_q1' },
      { speaker: 'Student', time: '0:24', text: 'Great, here is my card. I will grab it at the pickup counter.' },
    ],
    questions: [
      {
        id: 'la2_q1',
        type: 'Note Completion',
        prompt: 'Price after showing a student ID: $______',
        answer: '6.65',
        clueQuote: 'if you show a student ID, it drops to six sixty-five.',
        explanation: 'Listen for the distractor ($7.40) before the corrected student price ($6.65).',
        explanationBangla: 'প্রথমে $7.40 বলা হলেও student ID দেখালে দাম $6.65 হয়—IELTS-এ এ ধরনের distractor প্রায়ই থাকে।',
      },
    ],
    source: 'curated',
  },
  {
    id: 'lis_b2p_marine_au',
    title: 'Coral Reef Recovery Briefing',
    level: 'IELTS Level',
    cefr: 'B2+',
    category: 'University Lecture',
    durationLabel: '1:55',
    accent: 'en-AU',
    questionType: 'Multiple Choice',
    pronunciationNote: 'Australian English often raises vowel height in words like "mate" and "today", and drops final /r/ in "water" and "coral".',
    transcript: [
      { speaker: 'Dr. Patel', time: '0:03', text: 'Good morning, everyone. Today we are reviewing the five-year coral nursery project off Cairns.' },
      { speaker: 'Dr. Patel', time: '0:14', text: 'Initially, volunteers assumed water clarity was the decisive factor in fragment survival. Actually, our dataset showed seasonal heat spikes accounted for nearly seventy percent of bleaching events.', isClue: true, questionId: 'lb2p_q1' },
      { speaker: 'Dr. Patel', time: '0:31', text: 'To respond, the team relocated two test nurseries four metres deeper where currents remain roughly two degrees cooler during January.' },
      { speaker: 'Dr. Patel', time: '0:44', text: 'By year four, survival rates climbed from forty-two to sixty-eight percent—encouraging, though not yet a permanent safeguard.' },
    ],
    questions: [
      {
        id: 'lb2p_q1',
        type: 'Multiple Choice',
        prompt: 'What turned out to be the main cause of coral bleaching in the study?',
        options: ['Low water clarity', 'Seasonal heat spikes', 'Strong ocean currents'],
        answer: 'Seasonal heat spikes',
        clueQuote: 'seasonal heat spikes accounted for nearly seventy percent of bleaching events.',
        explanation: 'The lecturer corrects an initial assumption ("volunteers assumed water clarity") using "Actually".',
        explanationBangla: 'প্রথমে water clarity ধারণা করা হলেও "Actually" দিয়ে বক্তা স্পষ্ট করেছেন যে seasonal heat spikes প্রধান কারণ।',
      },
      {
        id: 'lb2p_q2',
        type: 'Short Answer',
        prompt: 'How many metres deeper were the two test nurseries moved?',
        answer: '4',
        clueQuote: 'relocated two test nurseries four metres deeper',
        explanation: 'Accept "4" or "four". Notice the contrast with "two" (number of nurseries / degrees cooler).',
        explanationBangla: 'দুটি নার্সারি ৪ মিটার গভীরে সরানো হয়েছিল।',
      },
    ],
    source: 'curated',
  },
  {
    id: 'lis_c1_energy_uk',
    title: 'Grid Storage Debate — Academic Seminar',
    level: 'IELTS Level',
    cefr: 'C1',
    category: 'Academic Discussion',
    durationLabel: '2:10',
    accent: 'en-GB',
    questionType: 'Sentence Completion',
    pronunciationNote: 'British RP features clear non-rhotic endings ("power" /ˈpaʊə/) and crisp /t/ articulation.',
    transcript: [
      { speaker: 'Hannah', time: '0:02', text: 'Most policy briefs praise lithium-ion batteries, yet they rarely address long-duration winter storage.' },
      { speaker: 'Professor', time: '0:12', text: 'Precisely. For multi-day wind droughts, pumped-hydro reservoirs still offer the most dependable backup—provided the local terrain permits it.', isClue: true, questionId: 'lc1_q1' },
      { speaker: 'Hannah', time: '0:25', text: 'So geography, rather than battery chemistry alone, dictates national storage strategy.' },
    ],
    questions: [
      {
        id: 'lc1_q1',
        type: 'Sentence Completion',
        prompt: 'For long wind droughts, __________ reservoirs remain the most dependable backup option.',
        answer: 'pumped-hydro',
        clueQuote: 'pumped-hydro reservoirs still offer the most dependable backup',
        explanation: 'Exact technical compound noun heard right before "reservoirs".',
        explanationBangla: 'দীর্ঘদিন বাতাস না থাকলে pumped-hydro জলাধার সবচেয়ে নির্ভরযোগ্য ব্যাকআপ দেয়।',
      },
    ],
    source: 'curated',
  },
];

export const MODEL_ANSWERS_SEED: ModelAnswerItem[] = [
  {
    id: 'ma_task2_remote_work',
    category: 'Academic Task 2',
    cefr: 'C2',
    bandTarget: 'Band 8.5 – 9.0 (Sample Target)',
    title: 'Remote Work: Productivity vs Urban Isolation',
    prompt: 'In many countries, an increasing number of employees work from home rather than commuting to an office. Do the advantages of this trend outweigh the disadvantages?',
    response:
      'Over the past decade, digital collaboration tools have enabled a substantial share of the workforce to swap daily commutes for home offices. While critics raise valid concerns regarding workplace isolation, I believe the long-term advantages of remote work—namely greater autonomy and reduced urban congestion—clearly outweigh its drawbacks, provided employers foster deliberate team connection.\n\nThe most compelling benefit of home-based work lies in reclaiming time and mental energy. In congested metropolitan areas, employees routinely lose two to three hours daily in traffic. Redirecting those hours towards focused deep work, family life, or continuing education enhances both individual well-being and overall output. Furthermore, employers gain access to a geographically diverse talent pool, allowing companies to prioritise competence over postcode.\n\nAdmittedly, prolonged physical separation can erode informal mentorship, particularly for recent graduates who rely on observing senior colleagues to absorb workplace norms. Left unchecked, remote teams may also experience diminished camaraderie and blurred boundaries between professional and personal hours.\n\nNevertheless, these shortcomings stem largely from poor management rather than the model itself. Organisations adopting structured hybrid schedules, scheduled in-person retreats, and clear digital cut-off policies consistently capture the flexibility of remote work without forfeiting collaboration. To a large extent, therefore, remote employment represents a decisive net gain for both modern workers and crowded cities.',
    vocabHighlights: [
      { word: 'reclaiming', bangla: 'পুনরুদ্ধার করা', meaning: 'taking back something valuable that was lost' },
      { word: 'erode informal mentorship', bangla: 'অনানুষ্ঠানিক পরামর্শদানের সংস্কৃতি ক্ষয় করা', meaning: 'gradually weaken casual learning from seniors' },
      { word: 'camaraderie', bangla: 'পারস্পরিক সৌহার্দ্য ও দলীয় আন্তরিকতা', meaning: 'mutual trust and friendship among colleagues' },
    ],
    collocations: [
      'substantial share of the workforce',
      'compelling benefit',
      'geographically diverse talent pool',
      'blurred boundaries',
      'decisive net gain',
    ],
    cohesiveDevices: [
      'While critics raise valid concerns...',
      'The most compelling benefit...',
      'Admittedly,',
      'Nevertheless,',
      'To a large extent, therefore,',
    ],
    grammarNotes: [
      'Uses concessive framing ("While..., I believe... provided...") in the thesis statement.',
      'Uses reduced participle clause ("Redirecting those hours...") as a crisp gerund subject.',
      'Uses accurate academic hedging ("stem largely from", "To a large extent") instead of sweeping claims.',
    ],
    summaryBangla: 'এই ব্যান্ড ৮.৫–৯.০ নমুনা উত্তরটিতে সরাসরি অবস্থান (clear position), বিপরীত যুক্তির স্বীকৃতি (Admittedly), এবং সূক্ষ্ম সমাধানমূলক উপসংহার (Nevertheless + hybrid policy) দেখানো হয়েছে।',
    published: true,
  },
  {
    id: 'ma_task1_energy_line',
    category: 'Academic Task 1',
    cefr: 'C1',
    bandTarget: 'Band 8.5 (Sample Target)',
    title: 'Overview & Data Synthesis: Electricity by Source (2000–2025)',
    prompt: 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant (Coal vs Renewables vs Natural Gas).',
    response:
      'The line graph illustrates the proportion of national electricity generated from three primary sources—coal, natural gas, and renewables—between 2000 and 2025.\n\nOverall, the energy mix underwent a dramatic transition away from coal towards cleaner alternatives. Whereas coal dominated supply at the beginning of the period, renewables recorded the sharpest growth and overtook both fossil fuels by the final year.\n\nIn 2000, coal accounted for just over half of total generation (52%), substantially exceeding natural gas (31%) and renewables (17%). Over the subsequent fifteen years, coal declined steadily to 35% in 2015 before falling more steeply to 18% in 2025. Conversely, natural gas fluctuated narrowly within a band of 30% to 38%, ending slightly lower than its peak at 34%.\n\nMeanwhile, renewable energy expanded gradually to 28% by 2015, after which its share accelerated markedly, surging to 48% by 2025—nearly triple its starting figure.',
    vocabHighlights: [
      { word: 'energy mix', bangla: 'জ্বালানি উৎসের বিন্যাস', meaning: 'combination of power sources used by a country' },
      { word: 'fluctuated narrowly', bangla: 'সীমিত পরিসরে ওঠানামা করেছে', meaning: 'varied only slightly up and down' },
      { word: 'markedly', bangla: 'লক্ষণীয়ভাবে', meaning: 'clearly and noticeably' },
    ],
    collocations: [
      'accounted for just over half',
      'declined steadily',
      'accelerated markedly',
      'nearly triple its starting figure',
    ],
    cohesiveDevices: ['Overall,', 'Whereas', 'Conversely,', 'Meanwhile,'],
    grammarNotes: [
      'Strong comparative overview with zero raw numbers dumped inside the overview paragraph.',
      'Mixes prepositional phrases ("before falling more steeply") and relative clauses ("after which its share...").',
    ],
    summaryBangla: 'Task 1-এ সংখ্যা বাদ দিয়ে পরিষ্কার Overview লেখা, প্রতিটি ট্রেন্ডকে তুলনা করা এবং "Conversely" দিয়ে বৈপরীত্য দেখানোই ব্যান্ড ৮+ এর মূল চাবিকাঠি।',
    published: true,
  },
  {
    id: 'ma_speaking_p2_mentor',
    category: 'Speaking Part 2',
    cefr: 'C1',
    bandTarget: 'Band 8.5 (Sample Target)',
    title: 'Describe a Teacher or Mentor Who Influenced You',
    prompt: 'Describe a teacher or mentor who had a positive impact on your learning. You should say who they were, how you met them, what they taught you, and explain why they influenced you.',
    response:
      'I would like to talk about Mr. Rafiq, my college English lecturer, who completely changed the way I approached communication. Before joining his class, I treated English strictly as an exam subject—memorising rules for multiple-choice tests without ever speaking a spontaneous sentence.\n\nDuring the very first week, he banned rote templates from our writing notebooks. Instead, he brought short newspaper editorials into class and asked us to debate the main argument for five minutes in pairs. Initially, I felt quite self-conscious about making grammar slips, yet his calm feedback made mistakes feel like stepping stones rather than failures.\n\nWhat genuinely sets him apart in my memory is his insistence on clarity over fancy vocabulary. Whenever someone forced an awkward thesaurus word into an essay, he would circle it and ask, "Would you actually say that to a friend over tea?" That single question taught me to value precision and authenticity, lessons that still guide my IELTS preparation today.',
    vocabHighlights: [
      { word: 'rote templates', bangla: 'মুখস্থ করা ছক/কাঠামো', meaning: 'mechanically memorised formats' },
      { word: 'self-conscious', bangla: 'জড়তাপূর্ণ / সংকোচবোধ', meaning: 'uncomfortably aware of how others judge you' },
      { word: 'stepping stones', bangla: 'এগিয়ে যাওয়ার ধাপ', meaning: 'actions that lead smoothly to progress' },
    ],
    collocations: [
      'spontaneous sentence',
      'grammar slips',
      'sets him apart',
      'value precision and authenticity',
    ],
    cohesiveDevices: ['Before joining...', 'During the very first week,', 'Initially,... yet...', 'What genuinely sets him apart'],
    grammarNotes: [
      'Uses cleft structure ("What genuinely sets him apart in my memory is...") for natural Band 8+ emphasis.',
      'Uses direct quoted speech to add vivid storytelling authenticity.',
    ],
    summaryBangla: 'Speaking Part 2-এ জটিল শব্দ মুখস্থ করার চেয়ে স্বাভাবিক গল্প বলার ভঙ্গি, ছোট্ট সংলাপ এবং স্পষ্ট উদাহরণ বেশি নম্বর এনে দেয়।',
    published: true,
  },
  {
    id: 'ma_speaking_p3_ai_edu',
    category: 'Speaking Part 3',
    cefr: 'C2',
    bandTarget: 'Band 8.5 – 9.0 (Sample Target)',
    title: 'Will Technology Replace Human Teachers?',
    prompt: 'Do you think digital learning tools will eventually replace traditional classroom teachers?',
    response:
      'I doubt they will replace teachers entirely, although they are undeniably reshaping what happens inside a classroom. Software excels at instant, personalised feedback—for instance, flagging recurring grammar patterns or letting a shy student practise pronunciation without fear of embarrassment. Having said that, education is rarely just information transfer. Effective teachers read subtle emotional cues, motivate disengaged learners, and model critical judgement in ways an algorithm simply cannot replicate. So the most realistic future is a partnership where digital tools handle repetitive drills, freeing human educators to focus on mentorship and deeper discussion.',
    vocabHighlights: [
      { word: 'undeniably reshaping', bangla: 'অস্বীকার্যভাবে নতুন রূপ দিচ্ছে', meaning: 'clearly transforming' },
      { word: 'subtle emotional cues', bangla: 'সূক্ষ্ম মানসিক ইঙ্গিত', meaning: 'small signs of how someone feels' },
      { word: 'disengaged learners', bangla: 'অমনোযোগী বা আগ্রহহীন শিক্ষার্থী', meaning: 'students who have lost focus or interest' },
    ],
    collocations: ['information transfer', 'model critical judgement', 'repetitive drills'],
    cohesiveDevices: ['I doubt..., although...', 'for instance,', 'Having said that,', 'So the most realistic future is'],
    grammarNotes: [
      'Balanced concession + concrete example + concise concluding synthesis—ideal 45-second Part 3 length.',
    ],
    summaryBangla: 'Part 3-এ সরাসরি হ্যাঁ/না না বলে শর্তসাপেক্ষ ও যুক্তিপূর্ণ ভারসাম্যপূর্ণ উত্তর দেওয়া উচ্চ ব্যান্ড নিশ্চিত করে।',
    published: true,
  },
];

export const QUESTION_BANK_SEED: QuestionBankItem[] = [
  {
    id: 'qb_read_b2_solar',
    module: 'reading',
    title: 'Floating Solar Panels on Reservoirs',
    cefr: 'B2',
    topic: 'Renewable Energy',
    difficulty: 'Intermediate',
    questionType: 'True / False / Not Given',
    durationMin: 8,
    passage:
      'Engineers in densely populated nations are increasingly installing floating photovoltaic panels on drinking-water reservoirs. Besides generating clean power without consuming agricultural land, the panels shade the water surface, reducing evaporation rates by up to twenty percent during dry seasons.',
    prompt: 'Floating solar panels reduce agricultural land available for rice farming.',
    options: ['TRUE', 'FALSE', 'NOT GIVEN'],
    answer: 'FALSE',
    explanation: 'The text explicitly says they generate power "without consuming agricultural land".',
    explanationBangla: 'প্যাসেজে স্পষ্টভাবে বলা হয়েছে এগুলো কৃষিজমি দখল না করেই বিদ্যুৎ উৎপাদন করে।',
    vocabNotes: [
      { word: 'photovoltaic', bangla: 'সৌরবিদ্যুৎ-সংক্রান্ত', meaning: 'converting light directly into electricity' },
      { word: 'evaporation', bangla: 'বাষ্পীভবন', meaning: 'liquid turning into vapour' },
    ],
    grammarNote: 'Use "without + verb-ing" (without consuming) to express contrast cleanly.',
    published: true,
  },
  {
    id: 'qb_lis_b1_library',
    module: 'listening',
    title: 'University Library Extended Hours',
    cefr: 'B1',
    topic: 'Campus Life',
    difficulty: 'Intermediate',
    questionType: 'Short Answer',
    durationMin: 5,
    accent: 'en-GB',
    transcript:
      'Librarian: Hello, welcome to the North Wing desk. During exam month, the quiet study hall stays open until midnight from Monday to Friday. On Saturdays it closes at 8:00 p.m.',
    prompt: 'What time does the quiet study hall close on Saturdays during exam month?',
    answer: '8:00 p.m.',
    explanation: 'Midnight applies Monday to Friday; Saturdays close at 8:00 p.m.',
    explanationBangla: 'রাত ১২টা সোমবার থেকে শুক্রবারের জন্য; শনিবার রাত ৮:০০টায় বন্ধ হয়।',
    published: true,
  },
  {
    id: 'qb_read_c1_microplastics',
    module: 'reading',
    title: 'Microplastics in Freshwater Rivers',
    cefr: 'C1',
    topic: 'Environment',
    difficulty: 'IELTS Level',
    questionType: 'Multiple Choice',
    durationMin: 10,
    passage:
      'While ocean plastic receives the lion’s share of media coverage, hydrologists warn that inland rivers act as both conduits and long-term reservoirs for synthetic microfibres washed from domestic laundry. Conventional municipal filters capture larger debris efficiently, yet particles smaller than five microns routinely slip through untouched.',
    prompt: 'Why do synthetic microfibres frequently enter freshwater rivers from homes?',
    options: [
      'Media coverage ignores river water quality',
      'Standard municipal filters miss extremely tiny particles under five microns',
      'Industrial tankers dump raw laundry detergent directly into rivers',
    ],
    answer: 'Standard municipal filters miss extremely tiny particles under five microns',
    explanation: 'Particles smaller than five microns pass through conventional filters untouched.',
    explanationBangla: 'সাধারণ ফিল্টার ৫ মাইক্রনের চেয়ে ছোট কণা আটকাতে পারে না।',
    vocabNotes: [
      { word: 'conduits', bangla: 'পরিবাহী মাধ্যম', meaning: 'channels that carry something along' },
    ],
    grammarNote: 'The expression "the lion’s share of" means the largest part.',
    published: true,
  },
];
