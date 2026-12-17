import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import ErrorMessage from './ErrorMessage';

const EXAMPLES = ['Intro to React Hooks', 'Basics of Copyright Law', 'Machine Learning for Beginners', 'Personal Finance 101'];

const PROGRESS = [
  'Understanding your topic…',
  'Designing the modules…',
  'Ordering lessons from basics to advanced…',
  'Saving your course…',
];

/** Captures the topic prompt and shows staged progress while the outline is generated. */
export default function PromptForm({ onSubmit }) {
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!submitting) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, PROGRESS.length - 1)), 2500);
    return () => clearInterval(id);
  }, [submitting]);

  const trimmed = topic.trim();
  const valid = trimmed.length >= 3 && trimmed.length <= 200;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(trimmed);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5 sm:p-6">
      <label htmlFor="topic" className="block text-sm font-semibold">
        What do you want to learn?
      </label>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          id="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. Intro to React Hooks"
          maxLength={200}
          disabled={submitting}
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950"
          autoFocus
        />
        <button type="submit" disabled={!valid || submitting} className="btn btn-primary py-2.5">
          <Sparkles className={`size-4 ${submitting ? 'animate-pulse' : ''}`} />
          {submitting ? 'Generating…' : 'Generate course'}
        </button>
      </div>

      {submitting ? (
        <p className="mt-3 text-sm text-indigo-600 dark:text-indigo-300" aria-live="polite">
          {PROGRESS[step]} <span className="text-slate-500">This usually takes 10–30 seconds.</span>
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setTopic(ex)}
              className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-300"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
      <ErrorMessage message={error} className="mt-4" />
    </form>
  );
}
