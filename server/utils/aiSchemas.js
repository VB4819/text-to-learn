import { z } from 'zod';

export const LIMITS = {
  modules: { min: 3, max: 6 },
  lessons: { min: 3, max: 5 },
  mcqs: { min: 4, max: 5 },
};

const str = z.string().trim().min(1);

/* ---------- course outline ---------- */

const outlineSchema = z.object({
  title: str.max(200),
  description: z.string().trim().max(2000).default(''),
  tags: z.array(z.string().trim()).default([]),
  modules: z
    .array(
      z.object({
        title: str.max(200),
        lessons: z.array(z.union([str, z.object({ title: str })])).min(1),
      })
    )
    .min(1),
});

/**
 * Validates and normalises an AI course outline.
 * Extra modules/lessons are trimmed; too few is an error so the caller can retry.
 */
export function normalizeOutline(raw) {
  const outline = outlineSchema.parse(raw);

  const modules = outline.modules.slice(0, LIMITS.modules.max).map((m) => ({
    title: m.title,
    lessons: m.lessons
      .map((l) => (typeof l === 'string' ? l : l.title))
      .slice(0, LIMITS.lessons.max),
  }));

  if (modules.length < LIMITS.modules.min) {
    throw new Error(`Outline has ${modules.length} modules; need at least ${LIMITS.modules.min}`);
  }
  const short = modules.find((m) => m.lessons.length < LIMITS.lessons.min);
  if (short) {
    throw new Error(`Module "${short.title}" has fewer than ${LIMITS.lessons.min} lessons`);
  }

  return {
    title: outline.title,
    description: outline.description,
    tags: [...new Set(outline.tags.map((t) => t.toLowerCase()).filter(Boolean))].slice(0, 8),
    modules,
  };
}

/* ---------- lesson content blocks ---------- */

const blockSchemas = {
  heading: z.object({ type: z.literal('heading'), text: str }),
  paragraph: z.object({ type: z.literal('paragraph'), text: str }),
  code: z.object({
    type: z.literal('code'),
    language: z.string().trim().default('text'),
    text: str,
  }),
  video: z.object({ type: z.literal('video'), query: str.max(150) }),
  mcq: z
    .object({
      type: z.literal('mcq'),
      question: str,
      options: z.array(str).min(2).max(6),
      answer: z.coerce.number().int(),
      explanation: z.string().trim().default(''),
    })
    .refine((b) => b.answer >= 0 && b.answer < b.options.length, {
      message: 'answer index out of range',
    }),
};

/** Normalise one block; returns null if it can't be salvaged. */
export function normalizeBlock(block) {
  if (!block || typeof block !== 'object') return null;
  const type = String(block.type || '').toLowerCase();

  // Accept a few common variations the model produces
  const candidate = { ...block, type };
  if (type === 'video' && !candidate.query) candidate.query = block.searchQuery || block.url;
  if (type === 'code' && !candidate.text) candidate.text = block.code;
  if (type === 'mcq' && typeof block.answer === 'string' && Array.isArray(block.options)) {
    const idx = block.options.indexOf(block.answer);
    if (idx !== -1) candidate.answer = idx;
  }

  const schema = blockSchemas[type];
  if (!schema) return null;
  const result = schema.safeParse(candidate);
  return result.success ? result.data : null;
}

const lessonSchema = z.object({
  title: z.string().trim().optional(),
  objectives: z.array(z.string().trim()).default([]),
  content: z.array(z.any()).min(1),
});

export function normalizeLesson(raw) {
  const lesson = lessonSchema.parse(raw);
  const content = lesson.content.map(normalizeBlock).filter(Boolean);

  const mcqs = content.filter((b) => b.type === 'mcq');
  const nonMcq = content.filter((b) => b.type !== 'mcq');

  if (!nonMcq.some((b) => b.type === 'paragraph')) {
    throw new Error('Lesson has no explanatory paragraphs');
  }
  if (mcqs.length < 1) throw new Error('Lesson has no valid MCQs');

  return {
    objectives: lesson.objectives.filter(Boolean).slice(0, 6),
    // Keep MCQs at the end, capped at the max
    content: [...nonMcq, ...mcqs.slice(0, LIMITS.mcqs.max)],
  };
}
