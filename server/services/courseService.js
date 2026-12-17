import Course from '../models/Course.js';
import Module from '../models/Module.js';
import Lesson from '../models/Lesson.js';
import { aiMode } from '../config/env.js';
import { notFound } from '../utils/AppError.js';
import { generateCourseOutline, generateLessonContent } from './aiService.js';

/** Stage 1 of the pipeline: outline only (cheap). Lessons are filled in lazily. */
export async function createCourseFromTopic(topic, creator) {
  const outline = await generateCourseOutline(topic);

  const course = await Course.create({
    title: outline.title,
    description: outline.description,
    tags: outline.tags,
    topic,
    creator,
    generatedBy: aiMode,
  });

  try {
    const modules = await Module.insertMany(
      outline.modules.map((m, i) => ({ title: m.title, course: course._id, order: i }))
    );

    const lessonDocs = outline.modules.flatMap((m, mi) =>
      m.lessons.map((title, li) => ({ title, module: modules[mi]._id, order: li }))
    );
    const lessons = await Lesson.insertMany(lessonDocs);

    await Promise.all(
      modules.map((mod) => {
        mod.lessons = lessons.filter((l) => l.module.equals(mod._id)).map((l) => l._id);
        return mod.save();
      })
    );
    course.modules = modules.map((m) => m._id);
    await course.save();
  } catch (err) {
    await deleteCourseTree(course._id); // don't leave half-written courses behind
    throw err;
  }

  return getCourseTree(course._id, creator);
}

export async function getCourseTree(courseId, creator) {
  const course = await Course.findOne({ _id: courseId, creator })
    .populate({
      path: 'modules',
      options: { sort: { order: 1 } },
      select: 'title order lessons',
      populate: {
        path: 'lessons',
        options: { sort: { order: 1 } },
        select: 'title order isEnriched',
      },
    })
    .lean();
  if (!course) throw notFound('Course');
  return course;
}

export async function listCourses(creator) {
  const courses = await Course.find({ creator })
    .sort({ createdAt: -1 })
    .select('title description tags topic modules createdAt generatedBy')
    .populate({ path: 'modules', select: 'lessons' })
    .lean();

  return courses.map(({ modules, ...c }) => ({
    ...c,
    moduleCount: modules.length,
    lessonCount: modules.reduce((n, m) => n + m.lessons.length, 0),
  }));
}

export async function deleteCourseTree(courseId) {
  const modules = await Module.find({ course: courseId }).select('_id').lean();
  await Lesson.deleteMany({ module: { $in: modules.map((m) => m._id) } });
  await Module.deleteMany({ course: courseId });
  await Course.deleteOne({ _id: courseId });
}

export async function deleteOwnedCourse(courseId, creator) {
  const course = await Course.exists({ _id: courseId, creator });
  if (!course) throw notFound('Course');
  await deleteCourseTree(courseId);
}

/** Loads a lesson plus its module and course, enforcing ownership. */
export async function loadOwnedLesson(lessonId, creator) {
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) throw notFound('Lesson');
  const mod = await Module.findById(lesson.module).lean();
  const course = mod && (await Course.findOne({ _id: mod.course, creator }).lean());
  if (!course) throw notFound('Lesson'); // don't reveal other users' lessons exist
  return { lesson, module: mod, course };
}

/** Resolves /courses/:courseId/module/:moduleIndex/lesson/:lessonIndex */
export async function findLessonIdByIndex(courseId, moduleIndex, lessonIndex, creator) {
  const course = await getCourseTree(courseId, creator);
  const lesson = course.modules[moduleIndex]?.lessons[lessonIndex];
  if (!lesson) throw notFound('Lesson');
  return lesson._id;
}

// De-duplicate concurrent generation of the same lesson (e.g. double clicks, React StrictMode).
const inFlight = new Map();

/** Stage 2 of the pipeline: generate full lesson content on first open. */
export async function ensureLessonContent({ lesson, module: mod, course }, { force = false } = {}) {
  if (lesson.isEnriched && !force) return lesson;

  const key = String(lesson._id);
  if (!inFlight.has(key)) {
    const job = (async () => {
      const generated = await generateLessonContent(course.title, mod.title, lesson.title);
      lesson.objectives = generated.objectives;
      lesson.content = generated.content;
      lesson.isEnriched = true;
      lesson.hinglishText = ''; // content changed, so the old translation is stale
      await lesson.save();
      return lesson;
    })().finally(() => inFlight.delete(key));
    inFlight.set(key, job);
  }
  return inFlight.get(key);
}

/** Prev/next navigation across module boundaries. */
export async function lessonNavigation(courseId, lessonId, creator) {
  const course = await getCourseTree(courseId, creator);
  const flat = course.modules.flatMap((m, mi) =>
    m.lessons.map((l, li) => ({ moduleIndex: mi, lessonIndex: li, title: l.title, _id: String(l._id) }))
  );
  const pos = flat.findIndex((l) => l._id === String(lessonId));
  return {
    position: pos + 1,
    total: flat.length,
    moduleIndex: flat[pos]?.moduleIndex,
    lessonIndex: flat[pos]?.lessonIndex,
    prev: pos > 0 ? flat[pos - 1] : null,
    next: pos < flat.length - 1 ? flat[pos + 1] : null,
  };
}

/** Plain-text version of a lesson for translation/TTS (code is skipped). */
export function lessonToPlainText(lesson) {
  return lesson.content
    .filter((b) => b.type === 'heading' || b.type === 'paragraph')
    .map((b) => b.text)
    .join('\n\n')
    .slice(0, 6000);
}
