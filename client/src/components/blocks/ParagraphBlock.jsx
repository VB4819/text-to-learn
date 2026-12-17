import { renderInline } from '../../utils/inlineText';

export default function ParagraphBlock({ text }) {
  return (
    <p className="my-4 leading-7 text-slate-700 dark:text-slate-300">
      {renderInline(text, {
        codeClassName: 'rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-slate-800',
      })}
    </p>
  );
}
