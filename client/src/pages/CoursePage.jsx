import { Link, useParams } from 'react-router-dom';
import { ChevronRight, CirclePlay } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { useAsync } from '../hooks/useAsync';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function CoursePage() {
  const { courseId } = useParams();
  const api = useApi();
  const { data, error, loading, reload } = useAsync(() => api.getCourse(courseId), [api, courseId]);

  if (loading) return <LoadingSpinner label="Loading course…" />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const { course } = data;
  const lessonCount = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  const done = course.modules.reduce((n, m) => n + m.lessons.filter((l) => l.isEnriched).length, 0);

  return (
    <article>
      <header>
        <div className="flex flex-wrap gap-2">
          {course.tags?.map((t) => (
            <span key={t} className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200">
              #{t}
            </span>
          ))}
          {course.generatedBy === 'template' && (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
              template mode
            </span>
          )}
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{course.title}</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">{course.description}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Link to={`/courses/${course._id}/module/0/lesson/0`} className="btn btn-primary">
            <CirclePlay className="size-4" /> {done > 0 ? 'Continue course' : 'Start course'}
          </Link>
          <span className="text-sm text-slate-500">
            {course.modules.length} modules · {lessonCount} lessons · {done} generated
          </span>
        </div>
      </header>

      <ol className="mt-10 space-y-4">
        {course.modules.map((mod, mi) => (
          <li key={mod._id} className="card overflow-hidden">
            <h2 className="border-b border-slate-200 bg-slate-50 px-5 py-3 font-semibold dark:border-slate-800 dark:bg-slate-900/60">
              <span className="mr-2 text-indigo-600 dark:text-indigo-400">Module {mi + 1}</span>
              {mod.title}
            </h2>
            <ol>
              {mod.lessons.map((lesson, li) => (
                <li key={lesson._id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <Link
                    to={`/courses/${course._id}/module/${mi}/lesson/${li}`}
                    className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <span className="w-8 text-slate-400">
                      {mi + 1}.{li + 1}
                    </span>
                    <span className="flex-1">{lesson.title}</span>
                    {lesson.isEnriched && <span className="text-xs text-emerald-600 dark:text-emerald-400">ready</span>}
                    <ChevronRight className="size-4 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </article>
  );
}
