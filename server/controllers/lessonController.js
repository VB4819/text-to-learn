import * as courses from '../services/courseService.js';
import { translateToHinglish, synthesizeSpeech } from '../services/aiService.js';
import { pcmToWav } from '../utils/wav.js';
import { TtlCache } from '../utils/ttlCache.js';
import { createHash } from 'node:crypto';
import { env } from '../config/env.js';

const audioCache = new TtlCache({ ttlMs: 6 * 60 * 60 * 1000, maxEntries: 50 });

async function respondWithLesson(res, ctx, user) {
  const lesson = await courses.ensureLessonContent(ctx);
  const navigation = await courses.lessonNavigation(ctx.course._id, lesson._id, user.sub);
  res.json({
    lesson,
    course: { _id: ctx.course._id, title: ctx.course.title },
    module: { _id: ctx.module._id, title: ctx.module.title },
    navigation,
  });
}

/** GET /api/lessons/:id */
export async function getLesson(req, res) {
  const ctx = await courses.loadOwnedLesson(req.valid.params.id, req.user.sub);
  await respondWithLesson(res, ctx, req.user);
}

/** GET /api/courses/:courseId/modules/:moduleIndex/lessons/:lessonIndex */
export async function getLessonByIndex(req, res) {
  const { courseId, moduleIndex, lessonIndex } = req.valid.params;
  const lessonId = await courses.findLessonIdByIndex(courseId, moduleIndex, lessonIndex, req.user.sub);
  const ctx = await courses.loadOwnedLesson(lessonId, req.user.sub);
  await respondWithLesson(res, ctx, req.user);
}

/** POST /api/lessons/:id/regenerate */
export async function regenerateLesson(req, res) {
  const ctx = await courses.loadOwnedLesson(req.valid.params.id, req.user.sub);
  const lesson = await courses.ensureLessonContent(ctx, { force: true });
  res.json({ lesson });
}

async function getHinglishText(ctx) {
  const lesson = await courses.ensureLessonContent(ctx);
  if (!lesson.hinglishText) {
    lesson.hinglishText = await translateToHinglish(lesson.title, courses.lessonToPlainText(lesson));
    await lesson.save();
  }
  return lesson.hinglishText;
}

/** GET /api/lessons/:id/hinglish  -> { text } */
export async function getHinglish(req, res) {
  const ctx = await courses.loadOwnedLesson(req.valid.params.id, req.user.sub);
  res.json({ text: await getHinglishText(ctx) });
}

/** POST /api/lessons/:id/hinglish-audio  -> audio/wav */
export async function getHinglishAudio(req, res) {
  const ctx = await courses.loadOwnedLesson(req.valid.params.id, req.user.sub);
  const voice = req.valid.body?.voiceName || env.gemini.ttsVoice;
  const text = await getHinglishText(ctx);
  const cacheKey = `${voice}:${createHash('sha1').update(text).digest('hex')}`;

  let wav = audioCache.get(cacheKey);
  if (!wav) {
    wav = pcmToWav(await synthesizeSpeech(text, voice));
    audioCache.set(cacheKey, wav);
  }

  res.set({
    'Content-Type': 'audio/wav',
    'Content-Length': wav.length,
    'Content-Disposition': `inline; filename="lesson-${ctx.lesson._id}-hinglish.wav"`,
  });
  res.send(wav);
}
