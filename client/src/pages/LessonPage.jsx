import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RefreshCw, Target } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { useAsync } from '../hooks/useAsync';
import { errorMessage } from '../utils/api';
import LessonRenderer from '../components/LessonRenderer';
import LessonPDFExporter from '../components/LessonPDFExporter';
import HinglishAudioPlayer from '../components/HinglishAudioPlayer';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function LessonPage() {
  const { courseId, moduleIndex, lessonIndex } = useParams();
  const api = useApi();
  const { data, error, loading, reload, setData } = useAsync(
    () => api.getLessonByIndex(courseId, moduleIndex, lessonIndex),
    [api, courseId, moduleIndex, lessonIndex]
  );
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState(null);

  if (loading)
    return (
      <LoadingSpinner
        label="Preparing your lesson…"
        hint="The first time you open a lesson, it's written by AI. This can take 10–20 seconds."
      />
    );
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const { lesson, course, module: mod, navigation: nav } = data;
  const link = (l) => `/courses/${courseId}/module/${l.moduleIndex}/lesson/${l.lessonIndex}`;

  async function regenerate() {
    if (!window.confirm('Rewrite this lesson with new AI-generated content?')) return;
    setRegenerating(true);
    setRegenError(null);
    try {
      const { lesson: fresh } = await api.regenerateLesson(lesson._id);
      setData({ ...data, lesson: fresh });
    } catch (err) {
      setRegenError(await errorMessage(err));
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <article>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-slate-500">
        <Link to={`/courses/${courseId}`} className="hover:text-indigo-600">
          {course.title}
        </Link>
        <ChevronRight className="size-3.5" />
        <span>{mod.title}</span>
      </nav>

      <header className="mt-3">
        <p className="text-xs font-medium tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
          Lesson {nav.position} of {nav.total}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{lesson.title}</h1>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <LessonPDFExporter lesson={lesson} courseTitle={course.title} moduleTitle={mod.title} />
          <button onClick={regenerate} disabled={regenerating} className="btn btn-ghost">
            <RefreshCw className={`size-4 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Rewriting…' : 'Regenerate'}
          </button>
        </div>
        <ErrorMessage message={regenError} className="mt-3" />
      </header>

      {lesson.objectives?.length > 0 && (
        <section className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-indigo-900 dark:text-indigo-200">
            <Target className="size-4" /> What you'll learn
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {lesson.objectives.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6">
        <HinglishAudioPlayer lessonId={lesson._id} lessonTitle={lesson.title} />
      </div>

      <div className="mt-8">
        {/* key resets quiz score when the content changes */}
        <LessonRenderer key={`${lesson._id}-${lesson.updatedAt}`} content={lesson.content} />
      </div>

      <nav className="mt-12 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2 dark:border-slate-800" aria-label="Lesson navigation">
        {nav.prev ? (
          <Link to={link(nav.prev)} className="card flex items-center gap-3 p-4 hover:border-indigo-300">
            <ChevronLeft className="size-5 shrink-0 text-slate-400" />
            <span className="min-w-0">
              <span className="block text-xs text-slate-500">Previous</span>
              <span className="block truncate text-sm font-medium">{nav.prev.title}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {nav.next ? (
          <Link to={link(nav.next)} className="card flex items-center justify-end gap-3 p-4 text-right hover:border-indigo-300">
            <span className="min-w-0">
              <span className="block text-xs text-slate-500">Next</span>
              <span className="block truncate text-sm font-medium">{nav.next.title}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-slate-400" />
          </Link>
        ) : (
          <Link to={`/courses/${courseId}`} className="card p-4 text-right text-sm font-medium hover:border-indigo-300">
            🎉 Course complete. Back to overview
          </Link>
        )}
      </nav>
    </article>
  );
}
