import { Router } from 'express';
import { requireAuth, authMode } from '../middlewares/auth.js';
import { validate, schemas } from '../middlewares/validate.js';
import { generationLimiter, audioLimiter } from '../middlewares/rateLimit.js';
import * as courseCtrl from '../controllers/courseController.js';
import * as lessonCtrl from '../controllers/lessonController.js';
import { searchYoutube } from '../controllers/youtubeController.js';
import { aiMode, env } from '../config/env.js';

const router = Router();

/* ---------- public ---------- */
router.get('/health', (_req, res) =>
  res.json({
    status: 'ok',
    aiMode,
    authMode,
    youtube: Boolean(env.youtubeApiKey),
    time: new Date().toISOString(),
  })
);

/* ---------- everything below needs a valid Auth0 access token ---------- */
router.use(requireAuth);

// Courses
router.post(
  '/courses/generate',
  generationLimiter,
  validate({ body: schemas.generateCourse }),
  courseCtrl.generateCourse
);
router.get('/courses', courseCtrl.listMyCourses);
router.get('/courses/:id', validate({ params: schemas.idParam }), courseCtrl.getCourse);
router.delete('/courses/:id', validate({ params: schemas.idParam }), courseCtrl.deleteCourse);
router.get(
  '/courses/:courseId/modules/:moduleIndex/lessons/:lessonIndex',
  validate({ params: schemas.lessonByIndex }),
  lessonCtrl.getLessonByIndex
);

// Lessons
router.get('/lessons/:id', validate({ params: schemas.idParam }), lessonCtrl.getLesson);
router.post(
  '/lessons/:id/regenerate',
  generationLimiter,
  validate({ params: schemas.idParam }),
  lessonCtrl.regenerateLesson
);
router.get('/lessons/:id/hinglish', validate({ params: schemas.idParam }), lessonCtrl.getHinglish);
router.post(
  '/lessons/:id/hinglish-audio',
  audioLimiter,
  validate({ params: schemas.idParam, body: schemas.tts }),
  lessonCtrl.getHinglishAudio
);

// Videos (API key stays on the server)
router.get('/youtube', validate({ query: schemas.youtubeQuery }), searchYoutube);

export default router;
