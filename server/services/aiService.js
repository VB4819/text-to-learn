import { GoogleGenAI } from '@google/genai';
import { env, aiMode } from '../config/env.js';
import { extractJson } from '../utils/parseJson.js';
import { normalizeOutline, normalizeLesson } from '../utils/aiSchemas.js';
import { AppError } from '../utils/AppError.js';
import { generateCoursePrompt, generateLessonPrompt, generateHinglishPrompt } from './prompts.js';
import { templateOutline, templateLesson, templateHinglish } from './templateEngine.js';

let client;
function gemini() {
  if (!client) client = new GoogleGenAI({ apiKey: env.gemini.apiKey });
  return client;
}

async function callGemini(prompt, { json = true, temperature = 0.7 } = {}) {
  const response = await gemini().models.generateContent({
    model: env.gemini.textModel,
    contents: prompt,
    config: {
      temperature,
      ...(json ? { responseMimeType: 'application/json' } : {}),
    },
  });
  const text = response.text;
  if (!text) throw new Error('AI returned an empty response');
  return text;
}

/**
 * Ask for JSON, then parse + validate. If the model returns something malformed,
 * retry once with the validation error appended so it can correct itself.
 */
async function generateValidated(prompt, normalize, { attempts = 2 } = {}) {
  let lastError;
  let currentPrompt = prompt;

  for (let i = 0; i < attempts; i++) {
    try {
      const raw = await callGemini(currentPrompt);
      return normalize(extractJson(raw));
    } catch (err) {
      lastError = err;
      if (err?.status === 429) break; // quota exceeded: retrying won't help
      currentPrompt = `${prompt}\n\nYour previous answer was invalid (${String(err.message).slice(0, 300)}). Return corrected RAW JSON only.`;
    }
  }

  console.error('[ai] generation failed:', lastError);
  const quota = lastError?.status === 429;
  throw new AppError(
    quota
      ? 'The AI service is rate-limited right now. Please wait a minute and try again.'
      : 'The AI could not generate valid content. Please try again or rephrase the topic.',
    quota ? 429 : 502
  );
}

export async function generateCourseOutline(topic) {
  if (aiMode === 'template') return normalizeOutline(templateOutline(topic));
  return generateValidated(generateCoursePrompt(topic), normalizeOutline);
}

export async function generateLessonContent(courseTitle, moduleTitle, lessonTitle) {
  if (aiMode === 'template') {
    return normalizeLesson(templateLesson(courseTitle, moduleTitle, lessonTitle));
  }
  return generateValidated(generateLessonPrompt(courseTitle, moduleTitle, lessonTitle), normalizeLesson);
}

export async function translateToHinglish(lessonTitle, englishText) {
  if (aiMode === 'template') return templateHinglish(lessonTitle);
  try {
    const text = await callGemini(generateHinglishPrompt(lessonTitle, englishText), {
      json: false,
      temperature: 0.5,
    });
    return text.trim();
  } catch (err) {
    console.error('[ai] hinglish translation failed:', err);
    throw new AppError('Could not translate this lesson to Hinglish right now.', 502);
  }
}

/** Returns raw 16-bit PCM (24 kHz mono) as a Buffer. */
export async function synthesizeSpeech(text, voiceName = env.gemini.ttsVoice) {
  if (aiMode === 'template') {
    throw new AppError('Hinglish audio needs GEMINI_API_KEY to be set on the server.', 503);
  }
  try {
    const response = await gemini().models.generateContent({
      model: env.gemini.ttsModel,
      contents: [{ parts: [{ text: `Say in a warm, friendly teaching voice: ${text}` }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
      },
    });
    const data = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
    if (!data) throw new Error('No audio in TTS response');
    return Buffer.from(data, 'base64');
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error('[ai] tts failed:', err);
    throw new AppError('Could not generate audio right now. Please try again.', 502);
  }
}
