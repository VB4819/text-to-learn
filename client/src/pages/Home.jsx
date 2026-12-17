import { useNavigate } from 'react-router-dom';
import { BookOpen, FileText, Languages, ListChecks, Sparkles, CirclePlay } from 'lucide-react';
import PromptForm from '../components/PromptForm';
import CourseCard from '../components/CourseCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useAppAuth } from '../context/AuthContext';
import { useCourses } from '../context/CoursesContext';
import { useApi } from '../hooks/useApi';
import { errorMessage } from '../utils/api';

const FEATURES = [
  { icon: Sparkles, title: 'Prompt to course', text: '3–6 modules with 3–5 lessons each, ordered from basics to advanced.' },
  { icon: ListChecks, title: 'Rich lessons', text: 'Objectives, explanations, code where it helps, and quizzes.' },
  { icon: CirclePlay, title: 'Video picks', text: 'A relevant YouTube explainer embedded in every lesson.' },
  { icon: Languages, title: 'Hinglish audio', text: 'Listen to any lesson explained in Hinglish.' },
  { icon: FileText, title: 'PDF export', text: 'Download formatted lessons to study offline.' },
  { icon: BookOpen, title: 'Saved courses', text: 'Your courses are saved to your account to revisit anytime.' },
];

export default function Home() {
  const { isLoading, isAuthenticated, login, signup } = useAppAuth();
  const { courses, loading, error, refresh, removeCourse } = useCourses();
  const api = useApi();
  const navigate = useNavigate();

  async function handleGenerate(topic) {
    try {
      const { course } = await api.generateCourse(topic);
      refresh();
      navigate(`/courses/${course._id}`);
    } catch (err) {
      throw new Error(await errorMessage(err));
    }
  }

  if (isLoading) return <LoadingSpinner />;

  if (!isAuthenticated) {
    return (
      <div className="py-8">
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Text-to-Learn</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">Turn any topic into a full course.</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
          Type what you want to learn. Get a structured course with lessons, videos, quizzes, Hinglish audio and PDF
          downloads in seconds.
        </p>
        <div className="mt-8 flex gap-3">
          <button onClick={() => login('/')} className="btn btn-primary px-6 py-3 text-base">
            Get started
          </button>
          <button onClick={signup} className="btn btn-ghost px-6 py-3 text-base">
            Create account
          </button>
        </div>
        <FeatureGrid />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Create a course</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Describe a topic and Text-to-Learn builds a complete course outline. Lessons are written when you open them.
        </p>
      </header>

      <PromptForm onSubmit={handleGenerate} />

      <section>
        <h2 className="mb-4 text-lg font-semibold">My courses</h2>
        {loading && courses.length === 0 ? (
          <LoadingSpinner label="Loading your courses…" />
        ) : error ? (
          <ErrorMessage message={error} onRetry={refresh} />
        ) : courses.length === 0 ? (
          <p className="card p-6 text-center text-sm text-slate-500">
            You haven't created any courses yet. Try one of the examples above.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {courses.map((c) => (
              <CourseCard key={c._id} course={c} onDelete={removeCourse} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function FeatureGrid() {
  return (
    <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map(({ icon: Icon, title, text }) => (
        <div key={title} className="card p-5">
          <Icon className="size-5 text-indigo-500" aria-hidden />
          <h3 className="mt-3 font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{text}</p>
        </div>
      ))}
    </div>
  );
}
