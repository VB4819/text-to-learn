import { useState } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import { renderInline } from '../../utils/inlineText';

const LETTERS = 'ABCDEF';

export default function MCQBlock({ question, options, answer, explanation, number, onAnswered }) {
  const [selected, setSelected] = useState(null);
  const answered = selected !== null;
  const correct = selected === answer;

  function choose(i) {
    if (answered) return;
    setSelected(i);
    onAnswered?.(i === answer);
  }

  return (
    <fieldset className="card my-4 p-5">
      <legend className="sr-only">Question {number}</legend>
      <p className="font-medium">
        <span className="mr-2 text-indigo-600 dark:text-indigo-400">Q{number}.</span>
        {renderInline(question)}
      </p>
      <div className="mt-4 grid gap-2">
        {options.map((opt, i) => {
          const isAnswer = i === answer;
          const isPicked = i === selected;
          let tone = 'border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:hover:bg-slate-800';
          if (answered && isAnswer) tone = 'border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40';
          else if (answered && isPicked) tone = 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40';
          else if (answered) tone = 'border-slate-200 opacity-60 dark:border-slate-700';

          return (
            <button
              key={i}
              type="button"
              onClick={() => choose(i)}
              disabled={answered}
              aria-pressed={isPicked}
              className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition disabled:cursor-default ${tone}`}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full border border-current text-xs font-semibold">
                {LETTERS[i]}
              </span>
              <span className="flex-1">{renderInline(opt)}</span>
              {answered && isAnswer && <CircleCheck className="size-5 text-emerald-600" aria-label="Correct answer" />}
              {answered && isPicked && !isAnswer && <CircleX className="size-5 text-red-600" aria-label="Your answer" />}
            </button>
          );
        })}
      </div>
      {answered && (
        <p
          className={`mt-4 rounded-lg p-3 text-sm ${correct ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'}`}
          aria-live="polite"
        >
          <strong>{correct ? 'Correct! ' : `Not quite. The answer is ${LETTERS[answer]}. `}</strong>
          {explanation && renderInline(explanation)}
        </p>
      )}
    </fieldset>
  );
}
