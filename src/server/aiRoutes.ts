import express from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import { ThinkingLevel, Type } from '@google/genai';
import { getGeminiClient } from './geminiClient.ts';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max
  },
});

const DOC_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
};

function resolveDocMimeType(file: Express.Multer.File): string {
  const ext = file.originalname.split('.').pop()?.toLowerCase() ?? '';
  if (DOC_MIME_MAP[ext]) {
    return DOC_MIME_MAP[ext];
  }
  return file.mimetype || 'application/octet-stream';
}

function isTransientError(message: string): boolean {
  return (
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('high demand') ||
    message.includes('ECONNRESET') ||
    message.includes('ETIMEDOUT')
  );
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < maxRetries && isTransientError(msg)) {
        const delayMs = 700 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

function parseJsonResponse<T>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return fallback;
  return JSON.parse(cleaned) as T;
}

function handleGeminiError(res: Response, err: unknown, fallbackMsg: string) {
  const rawMessage = err instanceof Error ? err.message : String(err);
  let extractedMessage = rawMessage;
  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed?.error?.message) {
      extractedMessage = String(parsed.error.message);
    }
  } catch {
    // Keep rawMessage
  }
  console.error('[AUVERSE AI Error]', extractedMessage);
  if (
    rawMessage.includes('API key') ||
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('403') ||
    rawMessage.includes('PERMISSION_DENIED')
  ) {
    return res.status(403).json({
      error: 'Gemini API key error. Please check your key in Settings > Secrets.',
    });
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return res.status(429).json({
      error: 'Gemini API quota temporarily reached. Please wait a moment and try again.',
    });
  }
  if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
    return res.status(503).json({
      error: 'Gemini is temporarily experiencing high demand. Please retry in a few seconds.',
    });
  }
  return res.status(500).json({ error: extractedMessage || fallbackMsg });
}

router.post('/analyze-doc', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF, DOCX, XLSX, PPTX, or text file.' });
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const mimeType = resolveDocMimeType(file);
    const allowedMimes = new Set(Object.values(DOC_MIME_MAP));
    if (!allowedMimes.has(mimeType)) {
      return res.status(400).json({
        error: 'Unsupported document type. Supported formats: PDF, DOCX, XLSX, PPTX, TXT, MD, CSV.',
      });
    }

    const ai = getGeminiClient();
    const isPlainTextDoc =
      mimeType === 'text/plain' || mimeType === 'text/markdown' || mimeType === 'text/csv';

    const promptText = question
      ? `Analyze the uploaded document thoroughly for an Alternate Universe (AU) story creator. Answer this specific question grounded strictly in the document: "${question}". Also summarize key points, extract character profiles if present, and propose up to 4 structured AU panels (iMessage chat, X post, or narration note) based on the content.`
      : `Analyze the uploaded document for an Alternate Universe (AU) story creator. Summarize key points, extract structured data (characters, timeline beats, relationships), and propose up to 4 ready-to-use AU panels (chat messages, social posts, or narration notes) grounded in the uploaded file.`;

    const docPart = isPlainTextDoc
      ? {
          text: `Uploaded file (${file.originalname}):\n\n${file.buffer.toString('utf-8')}`,
        }
      : {
          inlineData: {
            mimeType,
            data: file.buffer.toString('base64'),
          },
        };

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [docPart, { text: promptText }],
        },
        config: {
          systemInstruction:
            'You are an editorial story analyst inside AUVERSE Studio. Extract accurate, grounded insights from uploaded scripts, character sheets, outlines, spreadsheets, and slide decks. Return clean JSON matching the requested schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Concise executive summary of the document.' },
              answer: { type: Type.STRING, description: 'Direct grounded answer if a question was asked, else key takeaway.' },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 6 key bullet takeaways.',
              },
              extractedCharacters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    role: { type: Type.STRING },
                    username: { type: Type.STRING },
                    bio: { type: Type.STRING },
                  },
                },
              },
              suggestedPanels: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING, description: 'One of: chat, post, narration, story, email' },
                    skin: { type: Type.STRING, description: 'e.g. imessage, x-post, notepad, ig-story, gmail' },
                    summaryText: { type: Type.STRING },
                    lines: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          speaker: { type: Type.STRING },
                          text: { type: Type.STRING },
                        },
                      },
                    },
                  },
                },
              },
            },
            required: ['summary', 'keyPoints', 'extractedCharacters', 'suggestedPanels'],
          },
        },
      })
    );

    const parsed = parseJsonResponse(response.text, {});
    return res.json(parsed);
  } catch (err) {
    return handleGeminiError(res, err, 'Failed to analyze document.');
  }
});

router.post('/analyze-image', upload.single('image'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Please upload an image file (PNG, JPG, or WEBP).' });
    }

    const allowedImages = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
    if (!allowedImages.has(file.mimetype)) {
      return res.status(400).json({ error: 'Unsupported image format. Please use PNG, JPG, or WEBP.' });
    }

    const promptFocus =
      typeof req.body?.prompt === 'string' && req.body.prompt.trim().length > 0
        ? req.body.prompt.trim()
        : 'Analyze this image for an AU story creator: describe the visual mood, palette, any visible text or chat dialogue, and suggest how to turn it into an AU panel.';

    const ai = getGeminiClient();
    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype,
                data: file.buffer.toString('base64'),
              },
            },
            { text: promptFocus },
          ],
        },
        config: {
          systemInstruction:
            'You are a visual storytelling director for AUVERSE Studio. Inspect uploaded reference images or chat screenshots and return structured JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mood: { type: Type.STRING },
              paletteHex: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              detectedText: { type: Type.STRING },
              sceneDescription: { type: Type.STRING },
              suggestedCaption: { type: Type.STRING },
              suggestedPanelCategory: { type: Type.STRING },
              extractedDialogue: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    speaker: { type: Type.STRING },
                    text: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['mood', 'paletteHex', 'sceneDescription', 'suggestedCaption', 'suggestedPanelCategory'],
          },
        },
      })
    );

    const parsed = parseJsonResponse(response.text, {});
    return res.json(parsed);
  } catch (err) {
    return handleGeminiError(res, err, 'Failed to analyze image.');
  }
});

router.post('/story-architect', async (req: Request, res: Response) => {
  try {
    const { prompt, projectContext } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Please provide a story query or plotting prompt.' });
    }

    const ai = getGeminiClient();
    const contextBlock = projectContext
      ? `\n\nCurrent AU Project Context:\n${JSON.stringify(projectContext).slice(0, 12000)}`
      : '';

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${prompt.trim()}${contextBlock}`,
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          systemInstruction:
            'You are the Senior Story Architect in AUVERSE Studio. Reason deeply about character voices, pacing, emotional subtext, continuity across chat/social panels, and multi-thread storytelling. Provide concrete, actionable scene beats and panel suggestions in clean markdown.',
        },
      })
    );

    return res.json({
      analysis: response.text ?? '',
    });
  } catch (err) {
    return handleGeminiError(res, err, 'Failed to run story architect analysis.');
  }
});

router.post('/quick-write', async (req: Request, res: Response) => {
  try {
    const { mode, context, tone, characters } = req.body ?? {};
    if (typeof context !== 'string' || !context.trim()) {
      return res.status(400).json({ error: 'Please enter a prompt or snippet to continue.' });
    }

    const ai = getGeminiClient();
    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Mode: ${mode || 'chat-continuation'}\nTone: ${tone || 'natural, realistic, emotional'}\nCast: ${Array.isArray(characters) ? characters.join(', ') : 'Characters'}\nInput:\n${context.trim()}`,
        config: {
          systemInstruction:
            'You write ultra-realistic social media posts, replies, and text message exchanges for Alternate Universe (AU) fiction. Keep messages concise, lowercase/authentic where appropriate, and true to character voice. Return JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    speaker: { type: Type.STRING },
                    text: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['suggestions'],
          },
        },
      })
    );

    const parsed = parseJsonResponse(response.text, { suggestions: [] });
    return res.json(parsed);
  } catch (err) {
    return handleGeminiError(res, err, 'Failed to generate quick dialogue.');
  }
});

router.post('/grammar-check', async (req: Request, res: Response) => {
  try {
    const { text, style } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Please enter or load text to check grammar.' });
    }

    const mode =
      style === 'au-casual'
        ? 'AU Texting / Casual Lowercase (fix spelling, typos, tense, and real grammar errors while preserving natural lowercase texting vibe, slang, and voice)'
        : style === 'editorial'
          ? 'Editorial Story Narration (polish grammar, tense consistency, flow, punctuation, and rhythm for AU prose/notes)'
          : 'Standard Polish (correct grammar, spelling, capitalization, punctuation, and clarity while keeping the writer’s voice)';

    const ai = getGeminiClient();
    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Correction Mode: ${mode}\n\nText to review:\n${text.trim().slice(0, 8000)}`,
        config: {
          systemInstruction:
            'You are an expert fiction copy-editor for Alternate Universe (AU) writers inside AUVERSE Studio. Correct grammar, spelling, punctuation, and tense errors accurately without altering character names, handles (@user), or plot meaning. Return JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              correctedText: {
                type: Type.STRING,
                description: 'The full corrected version of the input text.',
              },
              changesSummary: {
                type: Type.STRING,
                description: 'One-sentence summary of what was corrected or confirmed clean.',
              },
              issues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    corrected: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      description: 'One of: grammar, spelling, punctuation, clarity, flow',
                    },
                  },
                },
              },
              auAlternatives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 2 natural alternative phrasings fitting AU storytelling.',
              },
            },
            required: ['correctedText', 'changesSummary', 'issues', 'auAlternatives'],
          },
        },
      })
    );

    const parsed = parseJsonResponse(response.text, {
      correctedText: text.trim(),
      changesSummary: 'No issues found.',
      issues: [],
      auAlternatives: [],
    });
    return res.json(parsed);
  } catch (err) {
    return handleGeminiError(res, err, 'Failed to run grammar correction.');
  }
});

export default router;
