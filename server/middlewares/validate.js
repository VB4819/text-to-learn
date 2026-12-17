import { z } from 'zod';
import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

/** Validates req.body / req.params / req.query against zod schemas. */
export const validate = (schemas) => (req, _res, next) => {
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new AppError(details[0]?.message || 'Invalid request', 400, details));
    }
    // req.query is a getter in Express 5, so store parsed values separately
    req.valid = { ...(req.valid || {}), [part]: result.data };
  }
  next();
};

export const objectId = z
  .string()
  .refine((v) => mongoose.isValidObjectId(v), { message: 'Invalid id' });

export const schemas = {
  idParam: z.object({ id: objectId }),
  generateCourse: z.object({
    topic: z
      .string({ error: 'Topic is required' })
      .trim()
      .min(3, 'Topic must be at least 3 characters')
      .max(200, 'Topic must be under 200 characters'),
  }),
  lessonByIndex: z.object({
    courseId: objectId,
    moduleIndex: z.coerce.number().int().min(0),
    lessonIndex: z.coerce.number().int().min(0),
  }),
  youtubeQuery: z.object({
    query: z.string().trim().min(2).max(150),
    max: z.coerce.number().int().min(1).max(3).default(1),
  }),
  tts: z.object({
    voiceName: z
      .string()
      .regex(/^[A-Za-z]+$/)
      .max(30)
      .optional(),
  }),
};
