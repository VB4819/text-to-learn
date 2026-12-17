import { useEffect, useState } from 'react';
import { Link, NavLink, useMatch } from 'react-router-dom';
import { BookOpen, GraduationCap, Plus, X } from 'lucide-react';
import { useAppAuth } from '../context/AuthContext';
import { useCourses } from '../context/CoursesContext';
import { useApi } from '../hooks/useApi';

/** Primary navigation: new course, saved courses, and the open course's lesson tree. */
export default function SidebarNavigation({ open, onClose }) {
  const { isAuthenticated } = useAppAuth();
  const { courses } = useCourses();
  const courseMatch = useMatch('/courses/:courseId/*');
  const lessonMatch = useMatch('/courses/:courseId/module/:moduleIndex/lesson/:lessonIndex');
  const courseId = courseMatch?.params.courseId;

  return (
    <>
      {/* mobile backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-slate-900/40 transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        aria-hidden
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Primary navigation"
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-white">
              <GraduationCap className="size-5" />
            </span>
            Text-to-Learn
          </Link>
          <button onClick={onClose} className="rounded-lg p-1 lg:hidden" aria-label="Close navigation">
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto p-4">
          <Link to="/" className="btn btn-primary w-full">
            <Plus className="size-4" /> New course
          </Link>

          {isAuthenticated && courseId && (
            <CourseTree courseId={courseId} active={lessonMatch?.params} />
          )}

          {isAuthenticated && (
            <section>
              <h2 className="mb-2 px-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                My courses
              </h2>
              {courses.length === 0 ? (
                <p className="px-2 text-sm text-slate-500">No courses yet.</p>
              ) : (
                <ul className="space-y-0.5">
                  {courses.map((c) => (
                    <li key={c._id}>
                      <NavLink
                        to={`/courses/${c._id}`}
                        className={({ isActive }) =>
                          `flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                            isActive || c._id === courseId
                              ? 'bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`
                        }
                      >
                        <BookOpen className="size-4 shrink-0" />
                        <span className="truncate">{c.title}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </nav>
      </aside>
    </>
  );
}

function CourseTree({ courseId, active }) {
  const api = useApi();
  const [course, setCourse] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getCourse(courseId)
      .then(({ course }) => !cancelled && setCourse(course))
      .catch(() => !cancelled && setCourse(null));
    return () => {
      cancelled = true;
    };
    // re-fetch when the active lesson changes so "generated" dots stay current
  }, [api, courseId, active?.moduleIndex, active?.lessonIndex]);

  if (!course) return null;

  return (
    <section>
      <h2 className="mb-2 px-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">This course</h2>
      <ol className="space-y-3">
        {course.modules.map((mod, mi) => (
          <li key={mod._id}>
            <p className="px-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {mi + 1}. {mod.title}
            </p>
            <ol className="mt-1 space-y-0.5 border-l border-slate-200 pl-2 ml-3 dark:border-slate-700">
              {mod.lessons.map((lesson, li) => {
                const isActive = active && Number(active.moduleIndex) === mi && Number(active.lessonIndex) === li;
                return (
                  <li key={lesson._id}>
                    <Link
                      to={`/courses/${courseId}/module/${mi}/lesson/${li}`}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex items-center gap-2 rounded-md px-2 py-1 text-sm ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`size-1.5 shrink-0 rounded-full ${lesson.isEnriched ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                        title={lesson.isEnriched ? 'Generated' : 'Not generated yet'}
                      />
                      <span className="truncate">{lesson.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
    </section>
  );
}
