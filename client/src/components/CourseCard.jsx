import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash } from 'lucide-react';

export default function CourseCard({ course, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`Delete "${course.title}"? This can't be undone.`)) return;
    setDeleting(true);
    try {
      await onDelete(course._id);
    } catch {
      setDeleting(false);
    }
  }

  return (
    <article className="card group relative flex flex-col p-5 transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-700">
      <h3 className="pr-8 font-semibold leading-snug">
        <Link to={`/courses/${course._id}`} className="after:absolute after:inset-0">
          {course.title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{course.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>
          {course.moduleCount} modules · {course.lessonCount} lessons
        </span>
        {course.tags?.slice(0, 3).map((t) => (
          <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
            #{t}
          </span>
        ))}
      </div>
      <button
        onClick={handleDelete}
        disabled={deleting}
        className="absolute top-4 right-4 z-10 rounded-lg p-1.5 text-slate-400 opacity-100 hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 dark:hover:bg-red-950/50"
        aria-label={`Delete ${course.title}`}
      >
        <Trash className="size-4" />
      </button>
    </article>
  );
}
