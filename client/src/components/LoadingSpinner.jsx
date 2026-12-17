import { LoaderCircle } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading…', hint, className = '' }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-3 py-16 text-center ${className}`}>
      <LoaderCircle className="size-8 animate-spin text-indigo-500" aria-hidden />
      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
      {hint && <p className="max-w-sm text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
