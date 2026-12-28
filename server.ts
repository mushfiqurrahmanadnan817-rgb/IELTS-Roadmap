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
