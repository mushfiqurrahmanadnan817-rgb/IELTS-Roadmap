import type { CefrLevel, GrammarTopic } from '../types/ielts';

export interface RichGrammarTopic extends GrammarTopic {
  cefr: CefrLevel;
  quiz: Array<{
    question: string;
    options: string[];
    answer: string;
    explanation: string;
    explanationBangla: string;
  }>;
}

export const FULL_GRAMMAR_BANK: RichGrammarTopic[] = [
  {
    id: 'gb-tenses',
    cefr: 'A2',
    category: 'Tenses',
    title: 'Tenses: Aspect & Time Markers',
    titleBangla: 'কালের সঠিক ব্যবহার ও সময়ের নির্দেশক',
    durationLabel: '20 min lesson',
    summary:
      'Choose tenses by timeline signals rather than guessing. IELTS Task 1 needs Past Simple for completed years and Present Perfect for changes continuing until now.',
    rules: [
      {
        rule: 'Past Simple for finished past time (in 2015, last year, ago)',
        example: 'Between 2012 and 2019, solar capacity rose from 12% to 41%.',
        bangla: 'অতীতের নির্দিষ্ট সময় থাকলে (in 2015, yesterday, ago) Past Simple ব্যবহার করুন।',
      },
      {
        rule: 'Present Perfect for unfinished time (since, over the past decade, yet)',
        example: 'Urban cycling lanes have expanded steadily over the last ten years.',
        bangla: 'অতীতে শুরু হয়ে বর্তমানে প্রভাব থাকা বা চলমান প্রবণতায় Present Perfect হয়।',
      },
      {
        rule: 'Past Perfect for the earlier of two past actions',
        example: 'By the time the train arrived, the commuters had already left the platform.',
        bangla: 'অতীতে দুটি কাজের মধ্যে যেটি আগে ঘটেছিল তাতে Past Perfect (had + V3) বসে।',
      },
    ],
    quiz: [
      {
        question: 'Since 2018, the university ______ three new sustainability laboratories.',
        options: ['opened', 'has opened', 'opens', 'had opened'],
        answer: 'has opened',
        explanation: '"Since 2018" links the past to the present, requiring the Present Perfect.',
        explanationBangla: '"Since 2018" অতীত থেকে বর্তমান পর্যন্ত সময় বোঝায়, তাই has opened সঠিক।',
      },
      {
        question: 'In 2005, export revenues ______ sharply following the tariff reduction.',
        options: ['have fallen', 'fell', 'fall', 'are falling'],
        answer: 'fell',
        explanation: '"In 2005" is a completed point in past time, so Past Simple is required.',
        explanationBangla: '"In 2005" নির্দিষ্ট অতীত সময়; এখানে Past Simple (fell) বসবে।',
      },
      {
        question: 'By the time the inspector reached the hall, the candidates ______ their booklets.',
        options: ['sealed', 'have sealed', 'had sealed', 'seal'],
        answer: 'had sealed',
        explanation: 'The sealing occurred before the inspector arrived, so Past Perfect shows the sequence.',
        explanationBangla: 'পরিদর্শক পৌঁছানোর আগেই কাজটি শেষ হয়েছিল, তাই Past Perfect (had sealed)।',
      },
    ],
  },
  {
    id: 'gb-sva',
    cefr: 'B1',
    category: 'Basic Grammar',
    title: 'Subject–Verb Agreement',
    titleBangla: 'কর্তা ও ক্রিয়ার সঠিক সংগতি',
    durationLabel: '16 min lesson',
    summary:
      'Match the finite verb to the true grammatical head noun—ignoring intervening prepositional phrases, appositives, or distractors.',
    rules: [
      {
        rule: 'Prepositional phrases do not change subject number',
        example: 'The number of applicants has doubled since January.',
        bangla: 'The number of হলে singular verb, কিন্তু A number of হলে plural verb বসে।',
      },
      {
        rule: 'Neither...nor / Either...or agrees with the nearest subject',
        example: 'Neither the coach nor the players were late for briefing.',
        bangla: 'Neither...nor থাকলে verb এর সবচেয়ে কাছের subject অনুযায়ী verb বসে।',
      },
      {
        rule: 'Uncountable nouns and gerund subjects take singular verbs',
        example: 'Collecting accurate survey data requires patience.',
        bangla: 'Gerund (verb+ing) বা uncountable noun subject হলে singular verb হয়।',
      },
    ],
    quiz: [
      {
        question: 'A number of rural schools ______ adopted digital whiteboards this year.',
        options: ['has', 'have', 'is', 'was'],
        answer: 'have',
        explanation: '"A number of" means "several" and always takes a plural verb.',
        explanationBangla: '"A number of" অর্থ "অনেকগুলো", তাই plural verb "have" বসবে।',
      },
      {
        question: 'Every one of the policy proposals ______ reviewed by the ethics board.',
        options: ['were', 'are', 'was', 'have been'],
        answer: 'was',
        explanation: '"Every one" is grammatically singular regardless of the plural noun "proposals".',
        explanationBangla: '"Every one" একবচন কর্তা, তাই singular verb "was" সঠিক।',
      },
      {
        question: 'Reading academic journals regularly ______ analytical vocabulary.',
        options: ['build', 'builds', 'are building', 'were building'],
        answer: 'builds',
        explanation: 'The gerund phrase "Reading academic journals" acts as a singular subject.',
        explanationBangla: '"Reading academic journals" একটি একক কাজ (gerund), তাই "builds"।',
      },
    ],
  },
  {
    id: 'gb-voice',
    cefr: 'B1',
    category: 'IELTS Writing Grammar',
    title: 'Active & Passive Voice',
    titleBangla: 'কর্তৃবাচ্য ও কর্মবাচ্যের ব্যবহার',
    durationLabel: '16 min lesson',
    summary:
      'Use Passive Voice purposefully in IELTS Process Diagrams, academic definitions, and objective reports where the process matters more than the doer.',
    rules: [
      {
        rule: 'Process Task 1: object + be + past participle',
        example: 'Once collected, the glass bottles are sorted by colour and crushed into cullet.',
        bangla: 'প্রক্রিয়া বা ডায়াগ্রাম বর্ণনায় কর্ম প্রধান হলে Passive (be + V3) ব্যবহার করুন।',
      },
      {
        rule: 'Active voice for direct arguments and clarity',
        example: 'Local municipalities must enforce stricter zoning rules.',
        bangla: 'Task 2-তে যুক্তিকে শক্তিশালী ও স্পষ্ট করতে Active voice বেশি কার্যকর।',
      },
      {
        rule: 'Impersonal reporting passives for formal tone',
        example: 'It is widely acknowledged that early education shapes lifelong earnings.',
        bangla: '"It is widely acknowledged that..." একাডেমিক লেখায় নিরপেক্ষ ভঙ্গি দেয়।',
      },
    ],
    quiz: [
      {
        question: 'In the final stage, the purified water ______ into sealed storage tanks.',
        options: ['pumps', 'is pumped', 'is pumping', 'pumped'],
        answer: 'is pumped',
        explanation: 'Water cannot pump itself; the passive form "is pumped" is required.',
        explanationBangla: 'পানি নিজেই পাম্প করে না, বরং পাম্প করা হয়—তাই "is pumped"।',
      },
      {
        question: 'By next quarter, the old library wing ______ completely.',
        options: ['will renovate', 'will be renovated', 'renovates', 'is renovating'],
        answer: 'will be renovated',
        explanation: 'A building receives the action of renovation, requiring future passive.',
        explanationBangla: 'ভবনটিকে সংস্কার করা হবে, তাই ভবিষ্যৎ passive "will be renovated"।',
      },
      {
        question: 'Choose the sentence with the most natural impersonal passive tone:',
        options: [
          'People say it that sleep helps memory.',
          'It is widely believed that adequate sleep consolidates memory.',
          'It believes widely that adequate sleep consolidates memory.',
          'Adequate sleep is believing to consolidate memory.',
        ],
        answer: 'It is widely believed that adequate sleep consolidates memory.',
        explanation: '"It is widely believed that..." is the standard academic impersonal passive pattern.',
        explanationBangla: '"It is widely believed that..." সঠিক একাডেমিক ইমপার্সোনাল প্যাসিভ গঠন।',
      },
    ],
  },
  {
    id: 'gb-speech',
    cefr: 'B2',
    category: 'Sentences & Connectors',
    title: 'Direct & Indirect Speech',
    titleBangla: 'প্রত্যক্ষ ও পরোক্ষ উক্তি',
    durationLabel: '18 min lesson',
    summary:
      'Backshift tenses and adjust pronouns and time expressions accurately when reporting interviews, research claims, or Speaking Part 2 anecdotes.',
    rules: [
      {
        rule: 'Tense backshift after past reporting verbs (said, claimed, reported)',
        example: 'She said, "I am moving next week." → She said she was moving the following week.',
        bangla: 'Reporting verb অতীতে হলে উদ্ধৃত ক্রিয়া এক ধাপ অতীতে যায় এবং সময়ের শব্দ বদলায়।',
      },
      {
        rule: 'Keep present tense when reporting universal facts or current truths',
        example: 'The lecturer explained that water boils at 100 degrees Celsius.',
        bangla: 'চিরন্তন সত্য বা বর্তমানেও প্রযোজ্য তথ্যের tense বদলানোর প্রয়োজন নেই।',
      },
      {
        rule: 'Indirect questions use statement word order (no inversion)',
        example: 'He asked where the conference hall was located.',
        bangla: 'Indirect question-এ auxiliary verb subject-এর পরে বসে; প্রশ্নবোধক চিহ্ন বসে না।',
      },
    ],
    quiz: [
      {
        question: 'The director asked us when the revised budget ______ ready.',
        options: ['would be', 'will be', 'is', 'would have been'],
        answer: 'would be',
        explanation: 'After past reporting verb "asked", "will be" backshifts to "would be".',
        explanationBangla: 'Reporting verb অতীতের (asked) হওয়ায় will থেকে would হয়।',
      },
      {
        question: 'Which indirect question uses the correct word order?',
        options: [
          'Could you tell me where is the nearest station?',
          'Could you tell me where the nearest station is?',
          'Could you tell me where does the station be?',
          'Could you tell me is where the nearest station?',
        ],
        answer: 'Could you tell me where the nearest station is?',
        explanation: 'Embedded questions keep statement word order: subject ("the nearest station") + verb ("is").',
        explanationBangla: 'Embedded বা indirect প্রশ্নে subject এর পরে verb বসে।',
      },
      {
        question: 'The survey respondents noted that they ______ the new tram route earlier that month.',
        options: ['try', 'have tried', 'had tried', 'will try'],
        answer: 'had tried',
        explanation: 'Past Simple / Present Perfect backshifts to Past Perfect after "noted".',
        explanationBangla: 'Past reporting verb-এর পর Past Perfect (had tried) ব্যবহার করা হয়।',
      },
    ],
  },
  {
    id: 'gb-prepositions',
    cefr: 'B1',
    category: 'Basic Grammar',
    title: 'Appropriate Prepositions',
    titleBangla: 'উপযুক্ত Preposition-এর প্রয়োগ',
    durationLabel: '18 min lesson',
    summary:
      'Many IELTS errors stem from literal Bangla-to-English preposition translation. Learn fixed verb, adjective, and noun collocations.',
    rules: [
      {
        rule: 'Common adjective + preposition pairs',
        example: 'beneficial to, reliant on, proficient in, responsible for, vulnerable to',
        bangla: 'যেমন: dependent on (নির্ভরশীল), proficient in (দক্ষ), beneficial to (উপকারী)।',
      },
      {
        rule: 'Common verb + preposition pairs',
        example: 'contribute to, result in, stem from, cope with, invest in',
        bangla: 'যেমন: result in (ফলাফল ঘটানো), stem from (উৎপত্তি হওয়া), insist on (জোর দেওয়া)।',
      },
      {
        rule: 'Task 1 data prepositions (by vs to vs at)',
        example: 'Sales rose by 15% (amount of change) to $200k (end point), peaking at $240k.',
        bangla: 'কতটুকু পরিবর্তন হলো তা বোঝাতে "by", কোন সংখ্যায় পৌঁছাল তাতে "to" বসে।',
      },
    ],
    quiz: [
      {
        question: 'Long-term urban heat islands contribute ______ higher nighttime energy demand.',
        options: ['for', 'to', 'on', 'with'],
        answer: 'to',
        explanation: 'The fixed collocation is "contribute to + noun/gerund".',
        explanationBangla: '"contribute"-এর পর সবসময় "to" preposition বসে।',
      },
      {
        question: 'Between 2016 and 2022, bicycle sales increased ______ 40 percent.',
        options: ['at', 'by', 'from', 'in'],
        answer: 'by',
        explanation: '"Increase by" expresses the amount or margin of growth.',
        explanationBangla: 'বৃদ্ধির পরিমাণ বোঝাতে "increased by" ব্যবহার করা হয়।',
      },
      {
        question: 'Coastal settlements are particularly vulnerable ______ rising sea levels.',
        options: ['at', 'against', 'to', 'for'],
        answer: 'to',
        explanation: 'The adjective "vulnerable" collocates with "to".',
        explanationBangla: '"vulnerable"-এর সঠিক preposition হলো "to"।',
      },
    ],
  },
  {
    id: 'gb-articles',
    cefr: 'A2',
    category: 'Basic Grammar',
    title: 'Articles: A, An, The & Zero Article',
    titleBangla: 'Articles (A, An, The) ও Zero Article',
    durationLabel: '14 min lesson',
    summary:
      'Because Bangla has no equivalent to "the", learners often omit articles before singular countable nouns or add "the" before general plural nouns.',
    rules: [
      {
        rule: 'Use a/an by sound, not spelling',
        example: 'an hour, a university, an honest assessment, a European city',
        bangla: 'উচ্চারণ স্বরবর্ণের (vowel sound) মতো হলে "an", ব্যঞ্জনবর্ণের মতো হলে "a"।',
      },
      {
        rule: 'Use "the" for specific, unique, or previously mentioned items',
        example: 'The chart shows the percentage of households with fibre access.',
        bangla: 'নির্দিষ্ট, অদ্বিতীয় বা আগে উল্লেখ করা বস্তুর আগে "the" বসে।',
      },
      {
        rule: 'Zero article for plural or uncountable nouns used generally',
        example: 'Education reduces poverty. (NOT: The education reduces the poverty.)',
        bangla: 'সাধারণ অর্থে uncountable বা plural noun-এর আগে "the" বসে না।',
      },
    ],
    quiz: [
      {
        question: '______ university in the northern district recently launched an AI lab.',
        options: ['An', 'A', 'The', 'No article'],
        answer: 'A',
        explanation: '"University" starts with the consonant sound /j/, so it takes "a".',
        explanationBangla: '"university"-এর উচ্চারণ /juː/ (ব্যঞ্জনধ্বনি), তাই "A" সঠিক।',
      },
      {
        question: '______ renewable energy is essential for reducing industrial emissions.',
        options: ['A', 'An', 'The', 'No article'],
        answer: 'No article',
        explanation: 'Here "renewable energy" is an uncountable noun used in a general sense.',
        explanationBangla: 'সাধারণ অর্থে uncountable noun-এর পূর্বে কোনো article বসে না।',
      },
      {
        question: 'I bought a notebook yesterday, and ______ notebook already fell apart.',
        options: ['a', 'an', 'the', 'no article'],
        answer: 'the',
        explanation: 'Use "the" on second mention because the listener now knows which notebook.',
        explanationBangla: 'দ্বিতীয়বার একই নির্দিষ্ট বস্তুর কথা বলায় "the" বসবে।',
      },
    ],
  },
  {
    id: 'gb-determiners',
    cefr: 'B1',
    category: 'Basic Grammar',
    title: 'Determiners & Quantifiers',
    titleBangla: 'Determiner ও পরিমাণবাচক শব্দ',
    durationLabel: '14 min lesson',
    summary:
      'Use quantifiers precisely with countable and uncountable nouns—especially in Task 1 comparisons ("fewer" vs "less", "many" vs "much").',
    rules: [
      {
        rule: 'Countable: many, few, a few, fewer, several',
        example: 'Fewer commuters drove cars after the metro line opened.',
        bangla: 'গণনাযোগ্য (countable) বহুবচন noun-এর সাথে fewer, many, a few বসে।',
      },
      {
        rule: 'Uncountable: much, little, a little, less, a great deal of',
        example: 'Much less water is consumed in hydroponic greenhouses.',
        bangla: 'অগণনযোগ্য (uncountable) noun-এর সাথে less, much, a little বসে।',
      },
      {
        rule: 'Few/Little (negative) vs A few/A little (positive)',
        example: 'A few students stayed to ask questions. / Few students knew the answer.',
        bangla: '"A few" মানে "অল্প কিছু (ইতিবাচক)", কিন্তু "few" মানে "প্রায় নেই বললেই চলে"।',
      },
    ],
    quiz: [
      {
        question: 'Significantly ______ plastic bottles were collected after the deposit scheme began.',
        options: ['less', 'fewer', 'little', 'much'],
        answer: 'fewer',
        explanation: '"Bottles" is a plural countable noun, so "fewer" is grammatically accurate.',
        explanationBangla: '"bottles" গণনাযোগ্য বহুবচন, তাই "fewer" সঠিক।',
      },
      {
        question: 'There is still ______ evidence to confirm the vaccine’s ten-year durability.',
        options: ['few', 'a few', 'little', 'many'],
        answer: 'little',
        explanation: '"Evidence" is uncountable, and "little" expresses insufficient quantity.',
        explanationBangla: '"evidence" অগণনযোগ্য এবং এখানে অপর্যাপ্ততা বোঝাতে "little" বসেছে।',
      },
      {
        question: 'Only ______ amount of funding was allocated to rural libraries.',
        options: ['a small', 'few', 'several', 'many'],
        answer: 'a small',
        explanation: '"Amount" pairs with singular adjectives like "a small", never plural quantifiers.',
        explanationBangla: '"amount" শব্দের আগে "a small" বসে (few বা many নয়)।',
      },
    ],
  },
  {
    id: 'gb-modals',
    cefr: 'B1',
    category: 'Modals & Word Forms',
    title: 'Modal Verbs & Academic Hedging',
    titleBangla: 'Modal Verbs ও একাডেমিক সতর্ক ভাষা',
    durationLabel: '16 min lesson',
    summary:
      'Modals express obligation, deduction, ability, and careful academic claims—preventing overgeneralization in Task 2 essays.',
    rules: [
      {
        rule: 'Hedging claims with may, might, could',
        example: 'Higher parking fees could discourage unnecessary solo driving.',
        bangla: 'সবসময় "will" না লিখে "could/might" দিয়ে যৌক্তিক সম্ভাবনা প্রকাশ করুন।',
      },
      {
        rule: 'Past deduction: must have / might have / can’t have + V3',
        example: 'The sensor must have malfunctioned during the storm.',
        bangla: 'অতীত সম্পর্কে দৃঢ় অনুমান বোঝাতে "must have + V3" ব্যবহৃত হয়।',
      },
      {
        rule: 'Obligation vs lack of obligation: mustn’t vs don’t have to',
        example: 'You mustn’t skip Task 1 overview. / You don’t have to memorise templates.',
        bangla: '"mustn’t" অর্থ নিষেধ, আর "don’t have to" অর্থ "করার প্রয়োজন নেই"।',
      },
    ],
    quiz: [
      {
        question: 'The lights are completely off and the gate is locked; the office ______ closed early.',
        options: ['must close', 'must have closed', 'should close', 'would close'],
        answer: 'must have closed',
        explanation: 'Logical deduction about a past event uses "must have + past participle".',
        explanationBangla: 'অতীতের ঘটনা নিয়ে নিশ্চিত অনুমান বোঝাতে "must have closed"।',
      },
      {
        question: 'Candidates ______ bring dictionaries into the examination room.',
        options: ['don’t have to', 'mustn’t', 'might not', 'wouldn’t'],
        answer: 'mustn’t',
        explanation: 'This expresses a strict rule/prohibition, so "mustn’t" is required.',
        explanationBangla: 'কঠোর নিষেধাজ্ঞা বোঝাতে "mustn’t" বসে।',
      },
      {
        question: 'Which modal best hedges an IELTS Task 2 prediction?',
        options: ['definitely will', 'could potentially', 'must always', 'cannot ever'],
        answer: 'could potentially',
        explanation: 'Measured academic writing prefers cautious phrasing like "could potentially".',
        explanationBangla: 'সতর্ক ও যৌক্তিক একাডেমিক ভাষার জন্য "could potentially" উত্তম।',
      },
    ],
  },
  {
    id: 'gb-conditionals',
    cefr: 'B2',
    category: 'Modals & Word Forms',
    title: 'Conditional Sentences (Zero to Mixed)',
    titleBangla: 'শর্তমূলক বাক্য (Zero, 1st, 2nd, 3rd ও Mixed)',
    durationLabel: '20 min lesson',
    summary:
      'Build sophisticated Band 7–8 hypothetical arguments in Writing Task 2 and Speaking Part 3 using accurate conditional clauses.',
    rules: [
      {
        rule: 'First Conditional (real future): If + Present Simple, will/may + V1',
        example: 'If governments subsidise solar panels, adoption will accelerate.',
        bangla: 'বাস্তব ভবিষ্যৎ সম্ভাবনায় If + Present Simple, মূল বাক্যে will/may + V1।',
      },
      {
        rule: 'Second Conditional (unreal present/hypothetical): If + Past Simple, would + V1',
        example: 'If cities banned private cars downtown, air quality would improve.',
        bangla: 'কাল্পনিক বা অবাস্তব পরিস্থিতিতে If + Past Simple, ... would + V1।',
      },
      {
        rule: 'Third Conditional (unreal past): If + Past Perfect, would have + V3',
        example: 'If planners had protected the wetlands, flooding would have been less severe.',
        bangla: 'অতীতে যা ঘটেনি তা নিয়ে অনুশোচনা বা বিশ্লেষণে If + had + V3, ... would have + V3।',
      },
    ],
    quiz: [
      {
        question: 'If the municipality ______ more shaded footpaths, summer commuting would feel safer.',
        options: ['builds', 'built', 'has built', 'will build'],
        answer: 'built',
        explanation: 'Second conditional pairs Past Simple ("built") with "would feel".',
        explanationBangla: '"would feel" থাকায় Second Conditional-এ "built" বসবে।',
      },
      {
        question: 'If the factory had upgraded its filters earlier, the river ______ polluted.',
        options: ['wouldn’t become', 'wouldn’t have become', 'won’t become', 'hadn’t become'],
        answer: 'wouldn’t have become',
        explanation: 'Third conditional requires "would (not) have + past participle".',
        explanationBangla: 'অতীতের কাল্পনিক ফলাফল (had upgraded) থাকায় "wouldn’t have become"।',
      },
      {
        question: 'Unless households ______ waste properly, recycling targets remain unachievable.',
        options: ['sort', 'will sort', 'sorted', 'would sort'],
        answer: 'sort',
        explanation: '"Unless" means "if not" and takes Present Simple in a zero/first conditional.',
        explanationBangla: '"Unless" যুক্ত শর্তবাক্যে Present Simple ("sort") বসে।',
      },
    ],
  },
  {
    id: 'gb-relatives',
    cefr: 'B2',
    category: 'Sentences & Connectors',
    title: 'Relative Clauses (Defining & Non-Defining)',
    titleBangla: 'Relative Clauses ও তথ্য সংযোজন',
    durationLabel: '16 min lesson',
    summary:
      'Combine choppy sentences smoothly into complex Band 7.5+ academic clauses using who, which, where, whose, and comma rules.',
    rules: [
      {
        rule: 'Defining clause (essential info, no commas, "that" allowed)',
        example: 'Students who revise mistakes weekly progress much faster.',
        bangla: 'অপরিহার্য তথ্য হলে কমা বসে না এবং who/which/that ব্যবহার করা যায়।',
      },
      {
        rule: 'Non-defining clause (extra info, commas required, never "that")',
        example: 'Public libraries, which remain free to enter, bridge digital inequality.',
        bangla: 'অতিরিক্ত তথ্য হলে দুই পাশে কমা বসে এবং "that" ব্যবহার করা যায় না।',
      },
      {
        rule: 'Use "whose" for possession across people and organisations',
        example: 'Cities whose transit systems are reliable suffer less congestion.',
        bangla: 'মালিকানা বা সম্পর্ক বোঝাতে "whose" ব্যবহার করুন।',
      },
    ],
    quiz: [
      {
        question: 'Dhaka’s metro rail, ______ opened its first phase in 2022, cut commute times.',
        options: ['that', 'which', 'who', 'where'],
        answer: 'which',
        explanation: 'Non-defining clauses between commas require "which" (never "that").',
        explanationBangla: 'কমার মাঝখানে অতিরিক্ত তথ্যের জন্য "which" বসে ("that" নয়)।',
      },
      {
        question: 'Countries ______ education budgets prioritise teacher training achieve higher literacy.',
        options: ['which', 'who', 'whose', 'where'],
        answer: 'whose',
        explanation: '"Whose" shows possession ("education budgets belonging to those countries").',
        explanationBangla: 'মালিকানা সম্পর্ক বোঝাতে "whose" সঠিক।',
      },
      {
        question: 'The neighbourhood ______ I grew up has doubled in population.',
        options: ['which', 'whose', 'where', 'that'],
        answer: 'where',
        explanation: 'Use "where" when referring to an action taking place inside a location.',
        explanationBangla: 'কোনো স্থানে কাজটি ঘটেছে বোঝাতে relative adverb "where" বসে।',
      },
    ],
  },
  {
    id: 'gb-gerunds',
    cefr: 'B2',
    category: 'Modals & Word Forms',
    title: 'Gerunds & Infinitives',
    titleBangla: 'Gerund (-ing) ও Infinitive (to + V1)',
    durationLabel: '16 min lesson',
    summary:
      'Stop losing Grammatical Accuracy marks after verbs like "enjoy", "avoid", "suggest", "afford", and prepositions such as "look forward to".',
    rules: [
      {
        rule: 'Verb + gerund (-ing): enjoy, avoid, admit, consider, suggest, keep',
        example: 'The committee suggested postponing the vote until Friday.',
        bangla: 'suggest, avoid, enjoy, consider ইত্যাদি verb-এর পর সরাসরি verb+ing বসে।',
      },
      {
        rule: 'Verb + to-infinitive: decide, afford, promise, manage, fail, tend',
        example: 'Many small firms cannot afford to upgrade older machinery.',
        bangla: 'afford, decide, manage, tend এর পর "to + base verb" বসে।',
      },
      {
        rule: 'Always use gerund after prepositions (including "to" in look forward to / commit to)',
        example: 'We look forward to welcoming visiting scholars next month.',
        bangla: 'যেকোনো preposition-এর পর verb এলে "-ing" যোগ হয় (look forward to meeting)।',
      },
    ],
    quiz: [
      {
        question: 'The report recommends ______ single-use packaging across campus cafeterias.',
        options: ['to ban', 'banning', 'ban', 'banned'],
        answer: 'banning',
        explanation: '"Recommend" directly followed by a verb takes a gerund (-ing).',
        explanationBangla: '"recommend"-এর পর সরাসরি ক্রিয়া এলে "-ing" (banning) হয়।',
      },
      {
        question: 'Residents look forward to ______ the renovated riverbank park.',
        options: ['visit', 'visiting', 'visited', 'have visited'],
        answer: 'visiting',
        explanation: 'In "look forward to", "to" is a preposition and requires a gerund.',
        explanationBangla: '"look forward to"-এর পর সবসময় verb+ing বসে।',
      },
      {
        question: 'Municipalities often struggle ______ long-term maintenance costs.',
        options: ['covering', 'to cover', 'cover', 'covered'],
        answer: 'to cover',
        explanation: '"Struggle" is followed by a to-infinitive ("to cover").',
        explanationBangla: '"struggle"-এর পর "to + V1" (to cover) ব্যবহৃত হয়।',
      },
    ],
  },
  {
    id: 'gb-phrasal',
    cefr: 'B2',
    category: 'Modals & Word Forms',
    title: 'Phrasal Verbs in Context & Grammar',
    titleBangla: 'Phrasal Verbs-এর ব্যাকরণগত নিয়ম',
    durationLabel: '16 min lesson',
    summary:
      'Know when a phrasal verb is separable (turn the lights off / turn them off) versus inseparable (come across an idea).',
    rules: [
      {
        rule: 'Separable phrasal verbs put pronouns in the middle',
        example: 'Turn it off. (NOT: Turn off it.)',
        bangla: 'Pronoun (it/them) সবসময় separable phrasal verb-এর মাঝখানে বসে।',
      },
      {
        rule: 'Inseparable phrasal verbs keep the particle next to the verb',
        example: 'Researchers came across a surprising pattern. (NOT: came a pattern across)',
        bangla: 'Inseparable phrasal verb-এ object সবসময় পুরো verb-টির পরে বসে।',
      },
      {
        rule: 'Prefer formal single verbs in Task 2 when needed',
        example: 'put off → postpone; find out → ascertain; bring up → raise',
        bangla: 'Speaking-এ phrasal verb স্বাভাবিক, তবে Academic Task 2-তে formal সমার্থক ব্যবহার করুন।',
      },
    ],
    quiz: [
      {
        question: 'The policy paper was confusing, so I had to look ______ twice.',
        options: ['up it', 'it up', 'through it', 'both it up and through it'],
        answer: 'it up',
        explanation: '"Look up" is separable; pronouns like "it" must sit between verb and particle.',
        explanationBangla: '"it" pronoun হওয়ায় separable verb-এর মাঝখানে বসবে: "look it up"।',
      },
      {
        question: 'Which sentence uses an inseparable phrasal verb correctly?',
        options: [
          'She ran an old tutor into.',
          'She ran into an old tutor at the bookshop.',
          'She ran her tutor old into.',
          'She into ran an old tutor.',
        ],
        answer: 'She ran into an old tutor at the bookshop.',
        explanation: '"Run into" (meet by chance) is inseparable.',
        explanationBangla: '"run into" আলাদা করা যায় না; object পরে বসবে।',
      },
      {
        question: 'Choose the most academic Task 2 equivalent for "cut down on":',
        options: ['take out', 'curtail', 'break off', 'hand over'],
        answer: 'curtail',
        explanation: '"Curtail" or "reduce" provides a more formal register in academic essays.',
        explanationBangla: 'একাডেমিক লেখায় "cut down on"-এর বদলে "curtail" বেশি মানানসই।',
      },
    ],
  },
  {
    id: 'gb-conjunctions',
    cefr: 'B1',
    category: 'Sentences & Connectors',
    title: 'Conjunctions & Contrast Linkers',
    titleBangla: 'Conjunction ও Contrast সংযোজক',
    durationLabel: '16 min lesson',
    summary:
      'Stop confusing subordinating conjunctions (although, because) with prepositions (despite, due to) and conjunctive adverbs (however, therefore).',
    rules: [
      {
        rule: 'Although / Even though + clause (Subject + Verb)',
        example: 'Although the budget was tight, the clinic stayed open.',
        bangla: 'Although / Even though-এর পরে পূর্ণ বাক্যাংশ (Subject + Verb) বসে।',
      },
      {
        rule: 'Despite / In spite of + noun phrase or gerund',
        example: 'Despite the tight budget, the clinic stayed open.',
        bangla: 'Despite / In spite of-এর পরে noun বা verb+ing বসে (সরাসরি clause নয়)।',
      },
      {
        rule: 'However / Nevertheless start a new sentence or follow a semicolon',
        example: 'Costs rose sharply; however, demand stayed resilient.',
        bangla: 'দুটি স্বাধীন বাক্যকে শুধু কমা + however দিয়ে জোড়া দেবেন না; semicolon ব্যবহার করুন।',
      },
    ],
    quiz: [
      {
        question: '______ rising fuel prices, domestic air travel rebounded in 2024.',
        options: ['Although', 'Despite', 'However', 'Whereas'],
        answer: 'Despite',
        explanation: '"Rising fuel prices" is a noun phrase, so preposition "Despite" is required.',
        explanationBangla: '"Rising fuel prices" একটি noun phrase; তাই "Despite" বসবে।',
      },
      {
        question: 'The trial succeeded in urban areas; ______, rural adoption remained slow.',
        options: ['although', 'despite', 'however', 'because'],
        answer: 'however',
        explanation: 'A semicolon followed by a comma requires a conjunctive adverb like "however".',
        explanationBangla: 'সেমিকোলন ও কমার মাঝে conjunctive adverb "however" সঠিক।',
      },
      {
        question: '______ he trained for months, he still felt nervous before the oral exam.',
        options: ['In spite of', 'Due to', 'Even though', 'Nevertheless'],
        answer: 'Even though',
        explanation: '"He trained for months" is a full clause, requiring "Even though".',
        explanationBangla: 'Subject + Verb যুক্ত clause থাকায় "Even though" বসবে।',
      },
    ],
  },
  {
    id: 'gb-transformation',
    cefr: 'B2+',
    category: 'IELTS Writing Grammar',
    title: 'Sentence Transformation & Paraphrasing',
    titleBangla: 'বাক্য রূপান্তর ও প্যারাফ্রেজিং',
    durationLabel: '20 min lesson',
    summary:
      'Paraphrase IELTS prompts naturally without mechanical synonym swaps—shift word class, voice, clause order, or nominalisation.',
    rules: [
      {
        rule: 'Verb → Noun (Nominalisation)',
        example: 'Cities are growing fast. → Rapid urbanisation poses infrastructure challenges.',
        bangla: 'Verb-কে Noun-এ রূপান্তর করে (growing fast → rapid urbanisation) লেখার মান বাড়ান।',
      },
      {
        rule: 'Active ↔ Passive re-framing',
        example: 'Tourism boosts local incomes. → Local incomes are substantially boosted by tourism.',
        bangla: 'Active থেকে Passive-এ বদলালে বাক্যের ফোকাস ও গঠন বদলে যায়।',
      },
      {
        rule: 'Subordinate ↔ Participial clause',
        example: 'Because it lacked funding, the museum closed. → Lacking funding, the museum closed.',
        bangla: 'কারণবাচক বাক্যকে participle clause দিয়ে সংক্ষিপ্ত ও সাবলীল করা যায়।',
      },
    ],
    quiz: [
      {
        question: 'Which rewrite best paraphrases "The city grew rapidly and needed more buses"?',
        options: [
          'The town went fast big and wanted extra buses.',
          'Rapid urban growth created an urgent need for additional public buses.',
          'The city was rapidly growing needing buses more.',
          'Rapidly, the city grew and more buses were needing.',
        ],
        answer: 'Rapid urban growth created an urgent need for additional public buses.',
        explanation: 'Nominalisation ("Rapid urban growth", "an urgent need") lifts register cleanly.',
        explanationBangla: 'Nominalisation ব্যবহার করে বাক্যটি সবচেয়ে প্রাকৃতিক ও একাডেমিক হয়েছে।',
      },
      {
        question: 'Rewrite "Not only does cycling save money, it also improves health" accurately:',
        options: [
          'Cycling saves money and is healthy also.',
          'Besides cutting commuting costs, cycling significantly benefits personal health.',
          'Despite saving money, cycling improves health.',
          'Cycling saves money; however, it improves health.',
        ],
        answer: 'Besides cutting commuting costs, cycling significantly benefits personal health.',
        explanation: '"Besides + -ing" accurately preserves the additive meaning of "not only...also".',
        explanationBangla: '"Besides + -ing" দুটি ইতিবাচক দিককে নিখুঁতভাবে যুক্ত করেছে।',
      },
      {
        question: 'Which transformed sentence keeps the exact meaning of "Although it rained, attendance rose"?',
        options: [
          'Due to the rain, attendance rose.',
          'In spite of the rain, attendance rose.',
          'Because it rained, attendance declined.',
          'Attendance rose unless it rained.',
        ],
        answer: 'In spite of the rain, attendance rose.',
        explanation: '"In spite of" preserves the concession/contrast expressed by "Although".',
        explanationBangla: '"Although"-এর বিপরীতার্থক ভাব "In spite of" দিয়ে সঠিকভাবে ধরে রাখা হয়েছে।',
      },
    ],
  },
  {
    id: 'gb-correction',
    cefr: 'B2',
    category: 'Basic Grammar',
    title: 'Sentence Correction Workshop',
    titleBangla: 'ভুল বাক্য শনাক্ত ও সংশোধন',
    durationLabel: '18 min lesson',
    summary:
      'Train your proofreading eye to spot fragments, double connectors, dangling modifiers, and tense slips before submitting an essay.',
    rules: [
      {
        rule: 'Never pair "Although" with "but" in the same sentence',
        example: 'Although it is expensive, it lasts longer. (NOT: Although... but...)',
        bangla: 'একই বাক্যে "Although" এবং "but" কখনোই একসাথে ব্যবহার করবেন না।',
      },
      {
        rule: 'Avoid dangling modifiers',
        example: 'Walking through the park, I saw children playing. (NOT: Walking... the trees were green.)',
        bangla: 'শুরুর -ing phrase-এর কাজটি অবশ্যই main clause-এর subject দ্বারা হতে হবে।',
      },
      {
        rule: 'Replace vague run-on commas with full stops or semicolons',
        example: 'Many students work part-time; this teaches budgeting skills.',
        bangla: 'দুটি পূর্ণ বাক্য শুধু কমা দিয়ে জোড়া দিলে তাকে comma splice বলে।',
      },
    ],
    quiz: [
      {
        question: 'Choose the grammatically correct sentence:',
        options: [
          'Although the exam was hard, but she achieved Band 8.',
          'Although the exam was hard, she achieved Band 8.',
          'Despite the exam was hard, she achieved Band 8.',
          'Because the exam was hard, she achieved Band 8 easily.',
        ],
        answer: 'Although the exam was hard, she achieved Band 8.',
        explanation: 'Remove the redundant "but" when opening with "Although".',
        explanationBangla: '"Although"-এর সাথে "but" বসে না; তাই দ্বিতীয় বাক্যটি সঠিক।',
      },
      {
        question: 'Fix the dangling modifier: "Reviewing the data, a sharp decline appeared."',
        options: [
          'Reviewing the data, a sharp decline was appearing.',
          'Reviewing the data, analysts noticed a sharp decline.',
          'While reviewing the data, a sharp decline came.',
          'Reviewed the data, a sharp decline appeared.',
        ],
        answer: 'Reviewing the data, analysts noticed a sharp decline.',
        explanation: '"Analysts" are the people doing the reviewing, fixing the dangling modifier.',
        explanationBangla: 'ডাটা বিশ্লেষণ করছে "analysts", কোনো "decline" নয়।',
      },
      {
        question: 'Identify the sentence WITHOUT a comma splice:',
        options: [
          'Solar panels are cheaper now, more homes are installing them.',
          'Solar panels are cheaper now, therefore more homes install them.',
          'Solar panels are cheaper now; consequently, more homes are installing them.',
          'Solar panels are cheaper now more homes are installing them.',
        ],
        answer: 'Solar panels are cheaper now; consequently, more homes are installing them.',
        explanation: 'A semicolon before "consequently," cleanly separates two independent clauses.',
        explanationBangla: 'সেমিকোলন ও "consequently," দুটি স্বাধীন বাক্যকে শুদ্ধভাবে যুক্ত করেছে।',
      },
    ],
  },
  {
    id: 'gb-parallel',
    cefr: 'B2+',
    category: 'IELTS Writing Grammar',
    title: 'Parallel Structure',
    titleBangla: 'সমান্তরাল বাক্য গঠন (Parallelism)',
    durationLabel: '14 min lesson',
    summary:
      'Keep paired ideas and lists in identical grammatical form (all nouns, all gerunds, or all infinitives) for crisp Band 8 rhythm.',
    rules: [
      {
        rule: 'Match list items in the same word form',
        example: 'Effective policy requires planning, funding, and monitoring. (NOT: to monitor)',
        bangla: 'তালিকার সব শব্দ একই রূপে (-ing বা noun বা to+V1) রাখুন।',
      },
      {
        rule: 'Balance correlative conjunctions (both...and, not only...but also)',
        example: 'The reform not only lowers emissions but also creates skilled jobs.',
        bangla: 'not only ... but also-এর উভয় পাশে সমান ব্যাকরণগত কাঠামো বসবে।',
      },
      {
        rule: 'Match items on both sides of comparisons (than / as...as)',
        example: 'Teaching in rural clinics is harder than working in city hospitals.',
        bangla: 'তুলনার উভয় দিকেই সমরূপ phrase ব্যবহার করুন।',
      },
    ],
    quiz: [
      {
        question: 'The workshop taught participants to analyse data, design surveys, and ______ findings.',
        options: ['presenting', 'present', 'presentation', 'presented'],
        answer: 'present',
        explanation: 'Match the infinitive sequence: (to) analyse, design, and present.',
        explanationBangla: 'সমান্তরাল গঠনের জন্য analyse, design-এর সাথে "present" মিলবে।',
      },
      {
        question: 'Choose the sentence with proper parallel structure:',
        options: [
          'The plan is both affordable and it reduces waste.',
          'The plan is both affordable and sustainable.',
          'The plan is affordable and sustainability.',
          'The plan both is affordable and reduces waste.',
        ],
        answer: 'The plan is both affordable and sustainable.',
        explanation: '"Both...and" pairs two matching adjectives: "affordable" and "sustainable".',
        explanationBangla: '"both...and" দুটি সমমানের adjective যুক্ত করেছে।',
      },
      {
        question: 'Commuting by bicycle is often faster than ______ in peak-hour traffic.',
        options: ['to sit', 'sitting', 'sat', 'sit'],
        answer: 'sitting',
        explanation: 'Pair the gerund "Commuting" with the gerund "sitting".',
        explanationBangla: '"Commuting"-এর সাথে তুলনা করতে gerund "sitting" বসবে।',
      },
    ],
  },
  {
    id: 'gb-inversion',
    cefr: 'C1',
    category: 'IELTS Writing Grammar',
    title: 'Inversion for Academic Emphasis',
    titleBangla: 'জোর প্রদানের জন্য Inversion কাঠামো',
    durationLabel: '18 min lesson',
    summary:
      'Use negative adverbial inversion (Not only, Seldom, Under no circumstances) sparingly—once per essay—for dramatic C1/Band 8.5–9 control.',
    rules: [
      {
        rule: 'Negative adverbial + auxiliary + subject + verb',
        example: 'Not only does renewable energy cut emissions, it also stabilises prices.',
        bangla: 'বাক্যের শুরুতে Not only/Seldom/Rarely এলে subject-এর আগে auxiliary verb বসে।',
      },
      {
        rule: 'Only when / Only after triggers inversion in the MAIN clause',
        example: 'Only after testing concluded did engineers approve the bridge.',
        bangla: '"Only after..." থাকলে মূল বাক্যাংশে inversion (did engineers approve) হয়।',
      },
      {
        rule: 'Conditional inversion without "If" (Had / Were / Should)',
        example: 'Had the council acted sooner, flood damage would have been minimal.',
        bangla: '"If the council had acted" এর বদলে আনুষ্ঠানিক রূপ "Had the council acted"।',
      },
    ],
    quiz: [
      {
        question: 'Rarely ______ such dramatic gains in adult literacy within five years.',
        options: ['economists observed', 'have economists observed', 'economists have observed', 'did observed economists'],
        answer: 'have economists observed',
        explanation: 'Opening with "Rarely" requires subject-auxiliary inversion: "have economists observed".',
        explanationBangla: '"Rarely" দিয়ে বাক্য শুরু হওয়ায় auxiliary verb কর্তার আগে বসবে।',
      },
      {
        question: 'Only after the audit finished ______ the discrepancy.',
        options: ['the board discovered', 'did the board discover', 'had discovered the board', 'the board did discover'],
        answer: 'did the board discover',
        explanation: 'Invert the main clause after "Only after + clause".',
        explanationBangla: '"Only after..." এর পর মূল clause-এ "did the board discover"।',
      },
      {
        question: '______ the project received timely funding, the lab would be open now.',
        options: ['If', 'Had', 'Were', 'Should'],
        answer: 'Had',
        explanation: 'Formal third conditional inversion replaces "If the project had received" with "Had the project received".',
        explanationBangla: '"If" বাদ দিয়ে Past Perfect conditional বোঝাতে শুরুতে "Had" বসে।',
      },
    ],
  },
  {
    id: 'gb-advanced',
    cefr: 'C1',
    category: 'IELTS Writing Grammar',
    title: 'Advanced Sentence Construction',
    titleBangla: 'উচ্চতর বাক্য গঠন (Cleft & Participle)',
    durationLabel: '22 min lesson',
    summary:
      'Vary sentence openings with cleft sentences, participial phrases, and concessive inversions to unlock Band 8+ Grammatical Range.',
    rules: [
      {
        rule: 'Cleft sentences spotlight the key reason or factor',
        example: 'What matters most is equitable access to reliable healthcare.',
        bangla: '"What matters most is..." কাঠামো পাঠকের দৃষ্টি মূল যুক্তির দিকে টানে।',
      },
      {
        rule: 'Absolute & participial phrases compress background detail',
        example: 'Equipped with real-time sensors, the grid balances supply automatically.',
        bangla: 'Participle phrase দিয়ে শুরু করলে বাক্য সংক্ষিপ্ত ও পরিণত শোনায়।',
      },
      {
        rule: 'Concessive "Adj/Adv + as/though + S + V"',
        example: 'Challenging as these reforms appear, they remain fiscally viable.',
        bangla: '"Although these reforms appear challenging"-এর উন্নত রূপ "Challenging as these reforms appear"।',
      },
    ],
    quiz: [
      {
        question: '______ drives long-term innovation is sustained investment in basic research.',
        options: ['That', 'What', 'Which', 'It'],
        answer: 'What',
        explanation: 'A wh-cleft sentence begins with "What" to focus on the subject complement.',
        explanationBangla: 'Cleft বাক্যে "যে বিষয়টি" বোঝাতে শুরুতে "What" বসে।',
      },
      {
        question: 'Ambitious ______ the proposal may sound, local councils have backed it.',
        options: ['despite', 'however', 'though', 'although'],
        answer: 'though',
        explanation: 'The advanced concessive pattern is "Adjective + as/though + Subject + Verb".',
        explanationBangla: 'উন্নত concessive গঠনে adjective-এর পরে "though" বা "as" বসে।',
      },
      {
        question: '______ by satellite telemetry, meteorologists issued warnings six hours early.',
        options: ['Guide', 'Guiding', 'Guided', 'To guiding'],
        answer: 'Guided',
        explanation: 'Meteorologists receive the guidance, so use the past participle "Guided".',
        explanationBangla: 'Passive অর্থ বোঝাতে past participle "Guided" দিয়ে বাক্য শুরু হবে।',
      },
    ],
  },
  {
    id: 'gb-punctuation',
    cefr: 'B2',
    category: 'IELTS Writing Grammar',
    title: 'Punctuation for Clarity & Range',
    titleBangla: 'বিরাম চিহ্নের নির্ভুল প্রয়োগ',
    durationLabel: '14 min lesson',
    summary:
      'Clean commas, semicolons, colons, and apostrophes raise readability and protect your Grammatical Accuracy band score.',
    rules: [
      {
        rule: 'Semicolon links two closely related complete sentences',
        example: 'Air travel expanded rapidly; rail upgrades lagged behind.',
        bangla: 'সম্পর্কযুক্ত দুটি পূর্ণ বাক্যের মাঝে সেমিকোলন (;) বসে।',
      },
      {
        rule: 'Colon introduces an explanation, list, or emphasis after a full clause',
        example: 'Three factors matter most: affordability, safety, and speed.',
        bangla: 'পূর্ণ বাক্যের পর তালিকা বা ব্যাখ্যা শুরু করতে কোলন (:) ব্যবহার হয়।',
      },
      {
        rule: 'Apostrophe: its (possessive) vs it’s (it is)',
        example: 'The city expanded its tram network; it’s now twice as large.',
        bangla: '"its" মানে এর (মালিকানা); "it’s" মানে "it is" বা "it has"।',
      },
    ],
    quiz: [
      {
        question: 'Choose the correctly punctuated sentence:',
        options: [
          'The report highlights three issues: cost, timing, and staffing.',
          'The report highlights: cost, timing, and staffing.',
          'The report highlights three issues; cost, timing, and staffing.',
          'The report highlights, three issues: cost timing and staffing.',
        ],
        answer: 'The report highlights three issues: cost, timing, and staffing.',
        explanation: 'A colon follows a complete clause ("The report highlights three issues").',
        explanationBangla: 'পূর্ণ বাক্যাংশের পর তালিকা দিতে কোলন (:) বসে।',
      },
      {
        question: 'Pick the sentence that uses "its / it’s" accurately:',
        options: [
          'The university doubled it’s scholarship budget this year.',
          'The university doubled its scholarship budget; it’s a major milestone.',
          'The university doubled its’ scholarship budget.',
          'Its clear that the campus needs more housing.',
        ],
        answer: 'The university doubled its scholarship budget; it’s a major milestone.',
        explanation: '"Its" shows possession; "it’s" contracts "it is".',
        explanationBangla: 'মালিকানায় "its" এবং "it is"-এর সংক্ষিপ্ত রূপে "it’s"।',
      },
      {
        question: 'Which sentence correctly punctuates an introductory adverbial clause?',
        options: [
          'When funding dropped the museum shortened its hours.',
          'When funding dropped, the museum shortened its hours.',
          'When funding dropped; the museum shortened its hours.',
          'When, funding dropped the museum shortened its hours.',
        ],
        answer: 'When funding dropped, the museum shortened its hours.',
        explanation: 'Always place a comma after a dependent clause opening a sentence.',
        explanationBangla: 'শুরুর dependent clause শেষ হলে একটি কমা বসে।',
      },
    ],
  },
  {
    id: 'gb-common-errors',
    cefr: 'B1',
    category: 'Basic Grammar',
    title: 'Common Grammatical Errors',
    titleBangla: 'বাংলাদেশি শিক্ষার্থীদের সাধারণ ব্যাকরণ ভুল',
    durationLabel: '16 min lesson',
    summary:
      'Eliminate high-frequency slip-ups: uncountable plurals ("informations", "advices"), redundant prepositions ("discuss about"), and double comparatives.',
    rules: [
      {
        rule: 'Uncountable nouns never take -s (information, advice, equipment, research)',
        example: 'She gave me useful advice. (NOT: useful advices / an advice)',
        bangla: 'information, advice, research, equipment শব্দগুলোতে কখনো -s বসে না।',
      },
      {
        rule: 'No extra preposition after discuss, emphasise, mention, comprise',
        example: 'We discussed the proposal. (NOT: discussed about the proposal)',
        bangla: 'discuss, emphasise, enter ইত্যাদি verb-এর পর about/on/into বসে না।',
      },
      {
        rule: 'Avoid double comparatives and "one of the + singular noun"',
        example: 'One of the biggest challenges is cost. (NOT: one of the biggest challenge)',
        bangla: '"one of the"-এর পর সবসময় plural noun (challenges) ও singular verb (is) বসে।',
      },
    ],
    quiz: [
      {
        question: 'Choose the error-free sentence:',
        options: [
          'The committee discussed about the new curriculum for two hours.',
          'The committee discussed the new curriculum for two hours.',
          'The committee discussed on the new curriculum for two hours.',
          'The committee has discussed about the curriculum yesterday.',
        ],
        answer: 'The committee discussed the new curriculum for two hours.',
        explanation: '"Discuss" is transitive and takes a direct object without "about".',
        explanationBangla: '"discuss"-এর পর "about" বসানো ভুল।',
      },
      {
        question: 'One of the primary ______ behind congestion is poorly timed traffic signals.',
        options: ['reason', 'reasons', 'reason’s', 'reasoning'],
        answer: 'reasons',
        explanation: '"One of the + plural noun" requires "reasons".',
        explanationBangla: '"one of the"-এর পর বহুবচন noun (reasons) বসে।',
      },
      {
        question: 'The technician provided clear ______ on calibrating the lab instruments.',
        options: ['advices', 'an advice', 'advice', 'many advice'],
        answer: 'advice',
        explanation: '"Advice" is uncountable; use "advice" or "pieces of advice".',
        explanationBangla: '"advice" uncountable noun, তাই এর সাথে "s" বা "an" বসে না।',
      },
    ],
  },
];
