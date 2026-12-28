import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-3.5-flash-lite';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Lightweight in-memory LRU cache for instant repeated word/sentence/grammar requests
const responseCache = new Map<string, unknown>();
const MAX_CACHE_ENTRIES = 250;

function getCache<T>(key: string): T | null {
  if (!responseCache.has(key)) return null;
  const val = responseCache.get(key) as T;
  // refresh insertion order
  responseCache.delete(key);
  responseCache.set(key, val);
  return val;
}

function setCache(key: string, val: unknown): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, val);
}

function parseJsonResponse<T>(raw: string | undefined, fallbackError: string): T {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error(fallbackError);
  }
  return JSON.parse(cleaned) as T;
}

function handleApiError(res: Response, err: unknown, label: string) {
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  console.error(`[${label}]`, err);
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
    });
  }
  return res.status(500).json({ error: message });
}

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.post('/api/ai/evaluate-writing', async (req: Request, res: Response) => {
  try {
    const { taskType, prompt, essay } = req.body as {
      taskType?: string;
      prompt?: string;
      essay?: string;
    };
    if (!essay || essay.trim().length < 25) {
      return res.status(400).json({ error: 'Please write at least 25 characters before requesting evaluation.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are a strict, calibrated official IELTS Writing Examiner. Evaluate fairly on 0.5 band increments (4.0 to 9.0) using official descriptors. Do not inflate scores. Provide practical, encouraging Bangla summary for Bangladeshi IELTS learners alongside precise English criteria feedback.',
      input: `Task type: ${taskType || 'Task 2'}\nPrompt: ${prompt || 'General IELTS essay'}\n\nCandidate essay:\n${essay.trim()}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overallBand: { type: 'number' },
            criteria: {
              type: 'object',
              properties: {
                taskAchievement: {
                  type: 'object',
                  properties: {
                    score: { type: 'number' },
                    label: { type: 'string' },
                    feedback: { type: 'string' },
                  },
                  required: ['score', 'label', 'feedback'],
                },
                coherence: {
                  type: 'object',
                  properties: {
                    score: { type: 'number' },
                    feedback: { type: 'string' },
                  },
                  required: ['score', 'feedback'],
                },
                lexical: {
                  type: 'object',
                  properties: {
                    score: { type: 'number' },
                    feedback: { type: 'string' },
                  },
                  required: ['score', 'feedback'],
                },
                grammar: {
                  type: 'object',
                  properties: {
                    score: { type: 'number' },
                    feedback: { type: 'string' },
                  },
                  required: ['score', 'feedback'],
                },
              },
              required: ['taskAchievement', 'coherence', 'lexical', 'grammar'],
            },
            summaryBangla: { type: 'string' },
            nextFocus: { type: 'string' },
            improvedExcerpt: { type: 'string' },
            mistakes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  corrected: { type: 'string' },
                  type: { type: 'string' },
                  explanation: { type: 'string' },
                  explanationBangla: { type: 'string' },
                },
                required: ['original', 'corrected', 'type', 'explanation', 'explanationBangla'],
              },
            },
          },
          required: ['overallBand', 'criteria', 'summaryBangla', 'nextFocus', 'improvedExcerpt', 'mistakes'],
        },
      },
    });

    const data = parseJsonResponse(interaction.output_text, 'Empty response from writing evaluator');
    return res.json(data);
  } catch (err) {
    return handleApiError(res, err, 'evaluate-writing');
  }
});

app.post('/api/ai/evaluate-speaking', async (req: Request, res: Response) => {
  try {
    const { part, question, transcript, durationSec } = req.body as {
      part?: string;
      question?: string;
      transcript?: string;
      durationSec?: number;
    };
    if (!transcript || transcript.trim().length < 15) {
      return res.status(400).json({ error: 'Please provide or record a speaking response first.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are a strict official IELTS Speaking Examiner. Score objectively in 0.5 increments (4.0 to 9.0) across Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, and Pronunciation clarity (inferred carefully from phrasing/flow/spelling cues; clearly note it is transcript-estimated). Include natural Bangla coaching summary and concrete mistakes.',
      input: `Part: ${part || 'Part 1'}\nDuration: ${durationSec || 45} seconds\nQuestion: ${question || 'IELTS Speaking prompt'}\n\nCandidate transcript:\n${transcript.trim()}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overallBand: { type: 'number' },
            criteria: {
              type: 'object',
              properties: {
                fluency: {
                  type: 'object',
                  properties: { score: { type: 'number' }, feedback: { type: 'string' } },
                  required: ['score', 'feedback'],
                },
                lexical: {
                  type: 'object',
                  properties: { score: { type: 'number' }, feedback: { type: 'string' } },
                  required: ['score', 'feedback'],
                },
                grammar: {
                  type: 'object',
                  properties: { score: { type: 'number' }, feedback: { type: 'string' } },
                  required: ['score', 'feedback'],
                },
                pronunciation: {
                  type: 'object',
                  properties: { score: { type: 'number' }, feedback: { type: 'string' } },
                  required: ['score', 'feedback'],
                },
              },
              required: ['fluency', 'lexical', 'grammar', 'pronunciation'],
            },
            summaryBangla: { type: 'string' },
            followUpQuestion: { type: 'string' },
            sampleBand8Response: { type: 'string' },
            mistakes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  corrected: { type: 'string' },
                  type: { type: 'string' },
                  explanation: { type: 'string' },
                  explanationBangla: { type: 'string' },
                },
                required: ['original', 'corrected', 'type', 'explanation', 'explanationBangla'],
              },
            },
          },
          required: ['overallBand', 'criteria', 'summaryBangla', 'followUpQuestion', 'sampleBand8Response', 'mistakes'],
        },
      },
    });

    const data = parseJsonResponse(interaction.output_text, 'Empty response from speaking evaluator');
    return res.json(data);
  } catch (err) {
    return handleApiError(res, err, 'evaluate-speaking');
  }
});

app.post('/api/ai/translate-sentence', async (req: Request, res: Response) => {
  try {
    const { sentence, context } = req.body as { sentence?: string; context?: string };
    if (!sentence || !sentence.trim()) {
      return res.status(400).json({ error: 'Sentence is required.' });
    }
    const cacheKey = `tr:${sentence.trim().toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json(cached);

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are an expert English-to-Bangla literary translator and IELTS reading mentor. Give natural, accurate Bangla meaning, highlight 2-3 useful words/collocations, and briefly note the grammar pattern.',
      input: `Context: ${context || 'Story reading'}\nSentence: "${sentence.trim()}"`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            bangla: { type: 'string' },
            patternNote: { type: 'string' },
            keywords: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  meaningBangla: { type: 'string' },
                  usage: { type: 'string' },
                },
                required: ['word', 'meaningBangla', 'usage'],
              },
            },
          },
          required: ['bangla', 'patternNote', 'keywords'],
        },
      },
    });

    const data = parseJsonResponse(interaction.output_text, 'Empty translation response');
    setCache(cacheKey, data);
    return res.json(data);
  } catch (err) {
    return handleApiError(res, err, 'translate-sentence');
  }
});

app.post('/api/ai/explain-clue', async (req: Request, res: Response) => {
  try {
    const { module, question, correctAnswer, userAnswer, excerpt } = req.body as {
      module?: string;
      question?: string;
      correctAnswer?: string;
      userAnswer?: string;
      excerpt?: string;
    };
    if (!question || !correctAnswer) {
      return res.status(400).json({ error: 'Question and correct answer are required.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are an IELTS Reading & Listening coach. Explain clearly why the correct answer works using exact clue phrasing, what trap/distractor to watch for next time, and give a crisp Bangla takeaway.',
      input: `Module: ${module || 'Listening'}\nQuestion: ${question}\nCorrect answer: ${correctAnswer}\nStudent answer: ${userAnswer || '(blank)'}\nTranscript / Passage:\n${excerpt || ''}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            whatToListenFor: { type: 'string' },
            nextTimeTip: { type: 'string' },
            clueQuote: { type: 'string' },
            explanationBangla: { type: 'string' },
          },
          required: ['whatToListenFor', 'nextTimeTip', 'clueQuote', 'explanationBangla'],
        },
      },
    });

    const data = parseJsonResponse(interaction.output_text, 'Empty explanation response');
    return res.json(data);
  } catch (err) {
    return handleApiError(res, err, 'explain-clue');
  }
});

app.post('/api/ai/check-grammar', async (req: Request, res: Response) => {
  try {
    const { text } = req.body as { text?: string };
    if (!text || text.trim().length < 5) {
      return res.status(400).json({ error: 'Enter a sentence or paragraph to check.' });
    }
    const cacheKey = `gr_v2:${text.trim().toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json(cached);

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are an expert IELTS grammar diagnostic engine for Bangladeshi learners. Return a natural Band 8 corrected version and list every grammar or usage issue. For each issue, classify `category` strictly as one of: "Tenses", "Sentence Structure", "Voice & Speech", "Parts of Speech", or "Advanced Grammar". Provide the exact `ruleName`, concise English explanation, clear Bangla explanation, 2 short `extraExamples` with natural Bangla translations, and 1 targeted 3-option `practiceQuiz` testing that exact rule. Keep everything crisp and accurate.',
      input: text.trim(),
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            correctedText: { type: 'string' },
            summaryBangla: { type: 'string' },
            issues: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  corrected: { type: 'string' },
                  type: { type: 'string' },
                  category: {
                    type: 'string',
                    enum: [
                      'Tenses',
                      'Sentence Structure',
                      'Voice & Speech',
                      'Parts of Speech',
                      'Advanced Grammar',
                    ],
                  },
                  ruleName: { type: 'string' },
                  explanation: { type: 'string' },
                  explanationBangla: { type: 'string' },
                  extraExamples: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        en: { type: 'string' },
                        bn: { type: 'string' },
                      },
                      required: ['en', 'bn'],
                    },
                  },
                  practiceQuiz: {
                    type: 'object',
                    properties: {
                      question: { type: 'string' },
                      options: { type: 'array', items: { type: 'string' } },
                      answer: { type: 'string' },
                    },
                    required: ['question', 'options', 'answer'],
                  },
                },
                required: [
                  'original',
                  'corrected',
                  'type',
                  'category',
                  'ruleName',
                  'explanation',
                  'explanationBangla',
                  'extraExamples',
                  'practiceQuiz',
                ],
              },
            },
          },
          required: ['correctedText', 'summaryBangla', 'issues'],
        },
      },
    });

    const data = parseJsonResponse(interaction.output_text, 'Empty grammar check response');
    setCache(cacheKey, data);
    return res.json(data);
  } catch (err) {
    return handleApiError(res, err, 'check-grammar');
  }
});

app.post('/api/ai/lookup-word', async (req: Request, res: Response) => {
  try {
    const { word, sentence } = req.body as { word?: string; sentence?: string };
    const cleanWord = (word || '').trim().replace(/^[^a-zA-Z'-]+|[^a-zA-Z'-]+$/g, '');
    if (!cleanWord) {
      return res.status(400).json({ error: 'A valid English word is required.' });
    }
    const cacheKey = `wd_v2:${cleanWord.toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json(cached);

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are an authoritative English-to-Bengali C2 & IELTS dictionary for Bangladeshi learners. Return: accurate concise Bengali meaning (`bangla`), concise English definition (`definition`), clear Bengali explanation of nuance/usage (`explanationBangla`), part of speech (`pos`), CEFR level (`cefr`: A1, A2, B1, B2, B2+, C1, or C2), standard British IPA (`ipaUk`), standard American IPA (`ipaUs`), 2-3 synonyms with Bengali meanings, 2-3 antonyms with Bengali meanings, a natural IELTS-grade example sentence tailored to context, its Bengali translation, 2-4 common collocations, and 2-4 related word family forms (`wordFamily`: { form, pos, bangla }). Keep every field crisp and accurate.',
      input: `Word: "${cleanWord}"\nContext sentence: "${(sentence || '').trim()}"`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            word: { type: 'string' },
            bangla: { type: 'string' },
            definition: { type: 'string' },
            explanationBangla: { type: 'string' },
            pos: { type: 'string' },
            cefr: {
              type: 'string',
              enum: ['A1', 'A2', 'B1', 'B2', 'B2+', 'C1', 'C2'],
            },
            ipa: { type: 'string' },
            ipaUk: { type: 'string' },
            ipaUs: { type: 'string' },
            example: { type: 'string' },
            exampleBangla: { type: 'string' },
            synonyms: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  bangla: { type: 'string' },
                },
                required: ['word', 'bangla'],
              },
            },
            antonyms: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  bangla: { type: 'string' },
                },
                required: ['word', 'bangla'],
              },
            },
            collocations: {
              type: 'array',
              items: { type: 'string' },
            },
            wordFamily: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  form: { type: 'string' },
                  pos: { type: 'string' },
                  bangla: { type: 'string' },
                },
                required: ['form', 'pos', 'bangla'],
              },
            },
          },
          required: [
            'word',
            'bangla',
            'definition',
            'explanationBangla',
            'pos',
            'cefr',
            'ipaUk',
            'ipaUs',
            'example',
            'exampleBangla',
            'synonyms',
            'antonyms',
            'collocations',
            'wordFamily',
          ],
        },
      },
    });

    const rawData = parseJsonResponse<Record<string, unknown>>(
      interaction.output_text,
      'Empty dictionary response'
    );
    const data = {
      ...rawData,
      ipa: String(rawData.ipa || rawData.ipaUk || rawData.ipaUs || ''),
    };
    setCache(cacheKey, data);
    return res.json(data);
  } catch (err) {
    return handleApiError(res, err, 'lookup-word');
  }
});

app.post('/api/ai/recommend-roadmap', async (req: Request, res: Response) => {
  try {
    const { bands, targetBand, topMistakes } = req.body as {
      bands?: Record<string, number>;
      targetBand?: number;
      topMistakes?: string[];
    };

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are an IELTS study roadmap strategist for Bangladeshi learners. Given current skill bands and recent mistakes, generate 3 high-leverage next practice tasks mapped strictly to modules: reading, listening, writing, speaking, vocabulary, or grammar.',
      input: `Current bands: ${JSON.stringify(bands || {})}\nTarget band: ${targetBand || 7.5}\nRecent mistakes: ${(topMistakes || []).join('; ')}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            focusHeadline: { type: 'string' },
            weeklyAdviceBangla: { type: 'string' },
            tasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  module: { type: 'string' },
                  title: { type: 'string' },
                  reasonBangla: { type: 'string' },
                  durationMin: { type: 'integer' },
                  route: { type: 'string' },
                },
                required: ['module', 'title', 'reasonBangla', 'durationMin', 'route'],
              },
            },
          },
          required: ['focusHeadline', 'weeklyAdviceBangla', 'tasks'],
        },
      },
    });

    const data = parseJsonResponse(interaction.output_text, 'Empty roadmap response');
    return res.json(data);
  } catch (err) {
    return handleApiError(res, err, 'recommend-roadmap');
  }
});

app.post('/api/ai/generate-batch', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      module?: string;
      cefr?: string;
      track?: string;
      topic?: string;
      questionType?: string;
      count?: number;
    };

    const allowedModules = ['reading', 'listening', 'writing', 'speaking', 'grammar', 'vocabulary'];
    const allowedCefr = ['A1', 'A2', 'B1', 'B2', 'B2+', 'C1', 'C2'];
    const mod = allowedModules.includes(String(body.module)) ? String(body.module) : 'reading';
    const cefr = allowedCefr.includes(String(body.cefr)) ? String(body.cefr) : 'B2';
    const track = String(body.track || 'Academic').slice(0, 60);
    const topic = String(body.topic || 'General Academic').slice(0, 80);
    const questionType = String(body.questionType || 'Multiple Choice').slice(0, 60);
    const count = Math.max(1, Math.min(20, Math.floor(Number(body.count) || 5)));

    const difficulty =
      cefr === 'A1' || cefr === 'A2'
        ? 'Beginner'
        : cefr === 'B1' || cefr === 'B2'
        ? 'Intermediate'
        : 'IELTS Level';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are a senior English curriculum author and IELTS assessment specialist. Generate strictly UNIQUE, non-duplicate, original practice questions tailored to Bangladeshi learners. Never claim official Cambridge or Oxford copyright. For reading, write a crisp original passage (60–110 words). For listening, write a realistic 3–5 line multi-speaker dialogue transcript separated by newlines. For every item include accurate options (for MCQ/TFNG/YNNG), exact matching answer string, clear English explanation, and natural Bangla explanation.',
      input: `Generate exactly ${count} unique original ${mod} questions.\nCEFR level: ${cefr}\nTrack: ${track}\nTopic: ${topic}\nQuestion type: ${questionType}\nDifficulty: ${difficulty}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  topic: { type: 'string' },
                  passage: { type: 'string' },
                  transcript: { type: 'string' },
                  accent: { type: 'string', enum: ['en-GB', 'en-US', 'en-AU'] },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  answer: { type: 'string' },
                  explanation: { type: 'string' },
                  explanationBangla: { type: 'string' },
                  grammarNote: { type: 'string' },
                },
                required: ['title', 'prompt', 'answer', 'explanation', 'explanationBangla'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const parsed = parseJsonResponse<{
      items?: Array<{
        title?: string;
        topic?: string;
        passage?: string;
        transcript?: string;
        accent?: 'en-GB' | 'en-US' | 'en-AU';
        prompt?: string;
        options?: string[];
        answer?: string;
        explanation?: string;
        explanationBangla?: string;
        grammarNote?: string;
      }>;
    }>(interaction.output_text, 'Empty response from batch generator');

    const now = Date.now();
    const items = (parsed.items || []).slice(0, count).map((raw, idx) => ({
      id: `ai_${mod}_${cefr.toLowerCase().replace('+', 'p')}_${now}_${idx + 1}`,
      module: mod,
      title: String(raw.title || `${topic} Drill ${idx + 1}`).slice(0, 180),
      cefr,
      track,
      provenance: 'ai_generated',
      topic: String(raw.topic || topic).slice(0, 80),
      difficulty,
      questionType,
      durationMin: mod === 'reading' ? 8 : mod === 'listening' ? 4 : 5,
      ...(mod === 'listening'
        ? {
            transcript: String(raw.transcript || ''),
            accent: raw.accent === 'en-US' || raw.accent === 'en-AU' ? raw.accent : 'en-GB',
          }
        : { passage: String(raw.passage || '') }),
      prompt: String(raw.prompt || '').trim(),
      options: Array.isArray(raw.options) && raw.options.length > 0 ? raw.options.map(String) : undefined,
      answer: String(raw.answer || '').trim(),
      explanation: String(raw.explanation || '').trim(),
      explanationBangla: String(raw.explanationBangla || '').trim(),
      grammarNote: raw.grammarNote ? String(raw.grammarNote).trim() : undefined,
      published: false,
    }));

    return res.json({ items });
  } catch (err) {
    return handleApiError(res, err, 'generate-batch');
  }
});

app.post('/api/ai/generate-practice', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      module?: string;
      track?: string;
      cefr?: string;
      topic?: string;
      questionCount?: number;
    };
    const mod = body.module === 'listening' || body.module === 'grammar' ? body.module : 'reading';
    const track = body.track === 'track-b' ? 'track-b' : 'track-a';
    const cefr =
      ['B1', 'B2', 'B2+', 'C1', 'C2'].includes(String(body.cefr))
        ? String(body.cefr)
        : track === 'track-b'
        ? 'C1'
        : 'B2';
    const topic = String(body.topic || '').trim().slice(0, 80);
    const count = Math.max(2, Math.min(6, Math.floor(Number(body.questionCount) || 4)));
    const trackGuidance =
      track === 'track-b'
        ? 'TRACK B (IELTS Band 8.0–9.0, C1–C2): Use sophisticated natural collocations, nuanced inference, complex subordinate/inverted syntax, academic tone, challenging distractors, and precise paraphrasing.'
        : 'TRACK A (IELTS Band 6.0–7.5, B1–B2): Use clear upper-intermediate academic English, practical IELTS collocations, direct-to-moderate paraphrasing, and constructive sentence-level coaching.';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are a senior IELTS examiner and Bengali curriculum designer. Generate ONE completely original, non-repetitive ${mod} practice set calibrated strictly to ${trackGuidance}\n- If reading: write 2–3 original paragraphs separated in passage array.\n- If listening: write a realistic 4–6 line multi-speaker dialogue in transcript array (UK, US, or AU accent) marking key clue lines isClue=true.\n- If grammar: focus on one advanced grammar target (e.g., Inversion, Conditionals, Parallelism, Cleft Sentences, Hedging Modals) with brief context sentences in passage.\nFor EVERY question include:\n- Exact matching answer string (if options are provided, answer MUST equal one of the options verbatim).\n- Detailed English explanation.\n- Detailed Bengali explanation (\`explanationBangla\`) explaining why the answer is right.\n- Bengali distractor breakdown (\`distractorNoteBangla\`) explaining why the other options are incorrect.\n- Relevant grammar rule in Bengali (\`grammarRuleBangla\`).\n- Extra EN + BN example sentence (\`exampleEn\`, \`exampleBn\`).\nAlso include 2–3 \`vocabNotes\` with Bengali meanings.`,
      input: `Module: ${mod}\nTrack: ${track === 'track-b' ? 'Track B (Band 8.0–9.0)' : 'Track A (Band 6.0–7.5)'}\nCEFR: ${cefr}\nTopic hint: ${topic || 'Choose a fresh academic, science, environment, society, or culture topic'}\nQuestions count: ${count}\nRandom seed: ${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            topic: { type: 'string' },
            accent: { type: 'string', enum: ['en-GB', 'en-US', 'en-AU'] },
            passage: { type: 'array', items: { type: 'string' } },
            transcript: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: { type: 'string' },
                  time: { type: 'string' },
                  text: { type: 'string' },
                  isClue: { type: 'boolean' },
                },
                required: ['speaker', 'time', 'text'],
              },
            },
            vocabNotes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  bangla: { type: 'string' },
                  meaning: { type: 'string' },
                },
                required: ['word', 'bangla', 'meaning'],
              },
            },
            grammarNote: { type: 'string' },
            pronunciationNote: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  prompt: { type: 'string' },
                  type: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  answer: { type: 'string' },
                  clueQuote: { type: 'string' },
                  explanation: { type: 'string' },
                  explanationBangla: { type: 'string' },
                  distractorNoteBangla: { type: 'string' },
                  grammarRuleBangla: { type: 'string' },
                  exampleEn: { type: 'string' },
                  exampleBn: { type: 'string' },
                },
                required: [
                  'prompt',
                  'type',
                  'options',
                  'answer',
                  'clueQuote',
                  'explanation',
                  'explanationBangla',
                  'distractorNoteBangla',
                  'grammarRuleBangla',
                  'exampleEn',
                  'exampleBn',
                ],
              },
            },
          },
          required: ['title', 'topic', 'vocabNotes', 'grammarNote', 'questions'],
        },
      },
    });

    const parsed = parseJsonResponse<Record<string, unknown>>(
      interaction.output_text,
      'Empty response from practice set generator'
    );
    const idPrefix = `ai_${mod}_${track}_${Date.now()}`;
    const rawQs = Array.isArray(parsed.questions) ? parsed.questions : [];
    const questions = rawQs.map((q, idx) => {
      const item = q as Record<string, unknown>;
      return {
        id: `${idPrefix}_q${idx + 1}`,
        prompt: String(item.prompt || ''),
        type: String(item.type || 'Multiple Choice'),
        options: Array.isArray(item.options) ? item.options.map(String) : undefined,
        answer: String(item.answer || ''),
        clueQuote: String(item.clueQuote || ''),
        explanation: String(item.explanation || ''),
        explanationBangla: String(item.explanationBangla || ''),
        distractorNoteBangla: String(item.distractorNoteBangla || ''),
        grammarRuleBangla: String(item.grammarRuleBangla || ''),
        exampleEn: String(item.exampleEn || ''),
        exampleBn: String(item.exampleBn || ''),
        track,
        cefr,
      };
    });

    return res.json({
      id: idPrefix,
      module: mod,
      track,
      cefr,
      title: String(parsed.title || `${topic || mod} Practice`),
      topic: String(parsed.topic || topic || 'Academic Practice'),
      durationMin: mod === 'reading' ? (track === 'track-b' ? 14 : 10) : mod === 'listening' ? 4 : 8,
      accent:
        parsed.accent === 'en-US' || parsed.accent === 'en-AU' || parsed.accent === 'en-GB'
          ? parsed.accent
          : 'en-GB',
      passage: Array.isArray(parsed.passage) ? parsed.passage.map(String) : undefined,
      transcript: Array.isArray(parsed.transcript) ? parsed.transcript : undefined,
      vocabNotes: Array.isArray(parsed.vocabNotes) ? parsed.vocabNotes : [],
      grammarNote: String(parsed.grammarNote || ''),
      pronunciationNote: parsed.pronunciationNote ? String(parsed.pronunciationNote) : undefined,
      questions,
    });
  } catch (err) {
    return handleApiError(res, err, 'generate-practice');
  }
});

app.post('/api/ai/coach-pronunciation', async (req: Request, res: Response) => {
  try {
    const { targetSentence, spokenTranscript, accent } = req.body as {
      targetSentence?: string;
      spokenTranscript?: string;
      accent?: string;
    };
    if (!targetSentence || !targetSentence.trim()) {
      return res.status(400).json({ error: 'Target sentence is required.' });
    }
    const spoken = (spokenTranscript || '').trim();
    if (!spoken) {
      return res.status(400).json({ error: 'Please record or enter what you said first.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are an expert English Pronunciation & Intonation Coach for Bengali-speaking IELTS learners. Compare the target sentence against the recognized spoken transcript strictly and fairly. Return word-level status (correct, close, or missed), IPA, realistic 0-100 scores for accuracy/fluency/completeness/clarity, stress/intonation notes, and helpful Bengali phonetic advice. Never inflate scores if words were missed.',
      input: `Accent target: ${accent || 'en-GB'}\nTarget sentence: "${targetSentence.trim()}"\nUser spoken transcript: "${spoken}"`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            accuracy: { type: 'number' },
            fluency: { type: 'number' },
            completeness: { type: 'number' },
            clarity: { type: 'number' },
            words: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  status: { type: 'string', enum: ['correct', 'close', 'missed'] },
                  ipa: { type: 'string' },
                  tip: { type: 'string' },
                },
                required: ['word', 'status', 'ipa'],
              },
            },
            stressTip: { type: 'string' },
            intonationTip: { type: 'string' },
            summaryBangla: { type: 'string' },
          },
          required: ['accuracy', 'fluency', 'completeness', 'clarity', 'words', 'stressTip', 'intonationTip', 'summaryBangla'],
        },
      },
    });

    const parsed = parseJsonResponse<Record<string, unknown>>(
      interaction.output_text,
      'Empty pronunciation coaching response.'
    );
    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err, 'coach-pronunciation');
  }
});

app.post('/api/ai/speaking-followup', async (req: Request, res: Response) => {
  try {
    const { part, topic, lastQuestion, userAnswer } = req.body as {
      part?: string;
      topic?: string;
      lastQuestion?: string;
      userAnswer?: string;
    };
    if (!userAnswer || userAnswer.trim().length < 5) {
      return res.status(400).json({ error: 'Please share a brief spoken or typed answer first.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are a natural, calm official IELTS Speaking Examiner. Ask one realistic follow-up question directly reacting to what the candidate actually said. Also provide a short encouraging Bengali hint on how to extend the answer toward Band 8+.',
      input: `IELTS Speaking ${part || 'Part 1'} | Topic: ${topic || 'Everyday life'}\nExaminer asked: "${lastQuestion || ''}"\nCandidate replied: "${userAnswer.trim()}"`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            examinerReaction: { type: 'string' },
            followUpQuestion: { type: 'string' },
            band8Tip: { type: 'string' },
            tipBangla: { type: 'string' },
          },
          required: ['examinerReaction', 'followUpQuestion', 'band8Tip', 'tipBangla'],
        },
      },
    });

    const parsed = parseJsonResponse<Record<string, unknown>>(
      interaction.output_text,
      'Empty examiner follow-up response.'
    );
    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err, 'speaking-followup');
  }
});

app.post('/api/ai/generate-full-test', async (req: Request, res: Response) => {
  try {
    const {
      module,
      testId,
      title,
      topic,
      bandTier,
      accent,
      sectionIndex,
      passageIndex,
      chartType,
      essayType,
      hasMap,
    } = req.body as {
      module?: 'listening' | 'reading' | 'writing' | 'speaking';
      testId?: string;
      title?: string;
      topic?: string;
      bandTier?: string;
      accent?: 'en-GB' | 'en-US' | 'en-AU';
      sectionIndex?: number;
      passageIndex?: number;
      chartType?: string;
      essayType?: string;
      hasMap?: boolean;
    };

    if (!module || !title) {
      return res.status(400).json({ error: 'Module and test title are required.' });
    }

    if (module === 'listening') {
      const sec = Math.min(4, Math.max(1, Number(sectionIndex) || 1));
      const secDesc =
        sec === 1
          ? 'Section 1: everyday transactional dialogue (form/booking/service enquiry, 2 speakers)'
          : sec === 2
          ? 'Section 2: community monologue or facility tour'
          : sec === 3
          ? 'Section 3: academic discussion among 2–3 students/tutor'
          : 'Section 4: university lecture monologue on an academic topic';

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You are an official IELTS Listening test author. Generate authentic, non-generic content with distractors, paraphrases, exact answer keys, passage evidence quotes, and concise Bengali explanations for Bangladeshi learners.',
        input: `Test: "${title}" | Topic: ${topic || 'General'} | Target: ${bandTier || 'Band 6–7'} | Accent: ${accent || 'en-GB'} | ${secDesc}.
Generate exactly 8 distinct IELTS Listening questions for this section (${hasMap && sec === 2 ? 'include 3 Map Labelling questions matching landmarks A-F' : 'mix Multiple Choice, Form/Note/Sentence Completion, Matching, and Short Answer'}).
Include a realistic 6–8 line multi-speaker transcript that contains every answer and distractor. Keep explanations concise and accurate.`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              sectionTitle: { type: 'string' },
              transcript: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    speaker: { type: 'string' },
                    time: { type: 'string' },
                    text: { type: 'string' },
                    isClue: { type: 'boolean' },
                  },
                  required: ['speaker', 'time', 'text'],
                },
              },
              mapLandmarks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    letter: { type: 'string' },
                    label: { type: 'string' },
                  },
                  required: ['letter', 'label'],
                },
              },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    prompt: { type: 'string' },
                    type: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    answer: { type: 'string' },
                    clueQuote: { type: 'string' },
                    explanation: { type: 'string' },
                    explanationBangla: { type: 'string' },
                  },
                  required: ['prompt', 'type', 'answer', 'clueQuote', 'explanation', 'explanationBangla'],
                },
              },
            },
            required: ['sectionTitle', 'transcript', 'questions'],
          },
        },
      });
      const parsed = parseJsonResponse<{
        sectionTitle: string;
        transcript: Array<{ speaker: string; time: string; text: string; isClue?: boolean }>;
        mapLandmarks?: Array<{ letter: string; label: string }>;
        questions: Array<Record<string, unknown>>;
      }>(interaction.output_text, 'Empty listening section response.');

      return res.json({
        testId: testId || `lis_${Date.now()}`,
        sectionIndex: sec,
        sectionTitle: parsed.sectionTitle,
        transcript: parsed.transcript,
        mapLandmarks: parsed.mapLandmarks || [],
        questions: (parsed.questions || []).map((q, i) => ({
          id: `${testId || 'lis'}_s${sec}_q${i + 1}`,
          sectionIndex: sec,
          prompt: String(q.prompt || ''),
          type: String(q.type || 'Multiple Choice'),
          options: Array.isArray(q.options) ? q.options.map(String) : undefined,
          answer: String(q.answer || ''),
          clueQuote: String(q.clueQuote || ''),
          explanation: String(q.explanation || ''),
          explanationBangla: String(q.explanationBangla || ''),
        })),
      });
    }

    if (module === 'reading') {
      const pIdx = Math.min(3, Math.max(1, Number(passageIndex) || 1));
      const qCount = pIdx === 3 ? 14 : 13;
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You are an official IELTS Academic Reading test author. Write crisp, authentic academic prose (4 substantial paragraphs labeled A–D) and realistic IELTS questions with exact evidence quotes and Bengali explanations.',
        input: `Test: "${title}" | Overall Topic: ${topic || 'Academic'} | Difficulty: ${bandTier || 'Band 6–7'} | Passage ${pIdx} of 3 (${pIdx === 1 ? 'accessible academic' : pIdx === 2 ? 'analytical upper-intermediate' : 'dense C1-C2 discursive argument'}).
Write 4 distinct paragraphs (A, B, C, D) and exactly ${qCount} questions mixing True/False/Not Given, Yes/No/Not Given, Multiple Choice, Matching Headings, Sentence Completion, Summary Completion, and Short Answer. Ensure every answer is strictly verifiable from the passage.`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              passageTitle: { type: 'string' },
              paragraphs: { type: 'array', items: { type: 'string' } },
              vocabNotes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    word: { type: 'string' },
                    bangla: { type: 'string' },
                    meaning: { type: 'string' },
                  },
                  required: ['word', 'bangla', 'meaning'],
                },
              },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    prompt: { type: 'string' },
                    type: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    answer: { type: 'string' },
                    clueQuote: { type: 'string' },
                    explanation: { type: 'string' },
                    explanationBangla: { type: 'string' },
                  },
                  required: ['prompt', 'type', 'answer', 'clueQuote', 'explanation', 'explanationBangla'],
                },
              },
            },
            required: ['passageTitle', 'paragraphs', 'questions'],
          },
        },
      });
      const parsed = parseJsonResponse<{
        passageTitle: string;
        paragraphs: string[];
        vocabNotes?: Array<{ word: string; bangla: string; meaning: string }>;
        questions: Array<Record<string, unknown>>;
      }>(interaction.output_text, 'Empty reading passage response.');

      return res.json({
        testId: testId || `rea_${Date.now()}`,
        passageIndex: pIdx,
        passageTitle: parsed.passageTitle,
        paragraphs: parsed.paragraphs || [],
        vocabNotes: parsed.vocabNotes || [],
        questions: (parsed.questions || []).map((q, i) => ({
          id: `${testId || 'rea'}_p${pIdx}_q${i + 1}`,
          passageIndex: pIdx,
          prompt: String(q.prompt || ''),
          type: String(q.type || 'Multiple Choice'),
          options: Array.isArray(q.options) ? q.options.map(String) : undefined,
          answer: String(q.answer || ''),
          clueQuote: String(q.clueQuote || ''),
          explanation: String(q.explanation || ''),
          explanationBangla: String(q.explanationBangla || ''),
        })),
      });
    }

    if (module === 'writing') {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You are a senior IELTS Academic Writing examiner & author. Create realistic Task 1 (with structured numeric series so the UI can draw an authentic SVG chart) + Task 2 prompts, plus distinct Band 7, Band 8, and Band 9 sample responses (concise high-quality model essays) and practical Bengali improvement tips.',
        input: `Test: "${title}" | Topic: ${topic || 'Global Issues'} | Target: ${bandTier || 'Band 7–8'} | Task 1 Format: ${chartType || 'Bar Chart'} | Task 2 Format: ${essayType || 'Opinion'}.`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              task1: {
                type: 'object',
                properties: {
                  chartType: { type: 'string' },
                  prompt: { type: 'string' },
                  unit: { type: 'string' },
                  labels: { type: 'array', items: { type: 'string' } },
                  series: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        values: { type: 'array', items: { type: 'number' } },
                      },
                      required: ['name', 'values'],
                    },
                  },
                  sampleBand7: { type: 'string' },
                  sampleBand8: { type: 'string' },
                  sampleBand9: { type: 'string' },
                  tipsBangla: { type: 'string' },
                },
                required: ['chartType', 'prompt', 'labels', 'series', 'sampleBand7', 'sampleBand8', 'sampleBand9', 'tipsBangla'],
              },
              task2: {
                type: 'object',
                properties: {
                  essayType: { type: 'string' },
                  prompt: { type: 'string' },
                  sampleBand7: { type: 'string' },
                  sampleBand8: { type: 'string' },
                  sampleBand9: { type: 'string' },
                  tipsBangla: { type: 'string' },
                },
                required: ['essayType', 'prompt', 'sampleBand7', 'sampleBand8', 'sampleBand9', 'tipsBangla'],
              },
            },
            required: ['task1', 'task2'],
          },
        },
      });
      const parsed = parseJsonResponse<Record<string, unknown>>(
        interaction.output_text,
        'Empty writing full test response.'
      );
      return res.json({ testId: testId || `wri_${Date.now()}`, title, topic, bandTier, ...parsed });
    }

    // Speaking full mock (Parts 1, 2, 3)
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are an official IELTS Speaking Examiner creating a complete 3-part Speaking mock test with realistic Band 8 and Band 9 sample answers and concise Bengali tips.',
      input: `Test: "${title}" | Theme: ${topic || 'Daily Life & Society'} | Target: ${bandTier || 'Band 7–8'}.
Generate:
- part1: 5 natural everyday interview questions connected loosely to the theme, plus sample Band 8 answers.
- part2: 1 complete cue card with 4 bullet points, 2 follow-up prompts, plus unique Band 8 and Band 9 monologues.
- part3: 5 abstract analytical discussion questions tied to Part 2, plus unique Band 8 & Band 9 sample responses.`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            part1: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  sampleBand8: { type: 'string' },
                  tipBangla: { type: 'string' },
                },
                required: ['question', 'sampleBand8', 'tipBangla'],
              },
            },
            part2: {
              type: 'object',
              properties: {
                cueCardTitle: { type: 'string' },
                bullets: { type: 'array', items: { type: 'string' } },
                followUps: { type: 'array', items: { type: 'string' } },
                sampleBand8: { type: 'string' },
                sampleBand9: { type: 'string' },
                tipBangla: { type: 'string' },
              },
              required: ['cueCardTitle', 'bullets', 'followUps', 'sampleBand8', 'sampleBand9', 'tipBangla'],
            },
            part3: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  sampleBand8: { type: 'string' },
                  sampleBand9: { type: 'string' },
                  tipBangla: { type: 'string' },
                },
                required: ['question', 'sampleBand8', 'sampleBand9', 'tipBangla'],
              },
            },
          },
          required: ['part1', 'part2', 'part3'],
        },
      },
    });
    const parsed = parseJsonResponse<Record<string, unknown>>(
      interaction.output_text,
      'Empty speaking full test response.'
    );
    return res.json({ testId: testId || `spk_${Date.now()}`, title, topic, bandTier, ...parsed });
  } catch (err) {
    return handleApiError(res, err, 'generate-full-test');
  }
});

// Always return JSON for unknown /api/* routes (never SPA HTML)
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Always return JSON for Express errors on /api/* (e.g., malformed JSON or large payloads)
app.use((err: Error & { status?: number }, req: Request, res: Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api/')) {
    console.error('[api-error]', err);
    const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    return res.status(status).json({ error: err.message || 'Server error while processing request.' });
  }
  return next(err);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.resolve(__dirname, 'dist', 'index.html'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IELTS Roadmap server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
