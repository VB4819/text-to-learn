import { useState } from 'react';
import HeadingBlock from './blocks/HeadingBlock';
import ParagraphBlock from './blocks/ParagraphBlock';
import CodeBlock from './blocks/CodeBlock';
import VideoBlock from './blocks/VideoBlock';
import MCQBlock from './blocks/MCQBlock';

const BLOCKS = {
  heading: HeadingBlock,
  paragraph: ParagraphBlock,
  code: CodeBlock,
  video: VideoBlock,
};

/** Iterates the lesson's content array and renders the right component for each block type. */
export default function LessonRenderer({ content = [] }) {
  const [score, setScore] = useState({ answered: 0, correct: 0 });
  const mcqTotal = content.filter((b) => b.type === 'mcq').length;
  let mcqNumber = 0;
  let quizHeadingShown = false;

  const onAnswered = (isCorrect) =>
    setScore((s) => ({ answered: s.answered + 1, correct: s.correct + (isCorrect ? 1 : 0) }));

  return (
    <div>
      {content.map((block, i) => {
        if (block.type === 'mcq') {
          mcqNumber += 1;
          const heading = !quizHeadingShown && (
            <div className="mt-10 mb-2 flex items-baseline justify-between">
              <h2 className="text-xl font-semibold">Check your understanding</h2>
              <span className="text-sm text-slate-500" aria-live="polite">
                {score.answered > 0 && `${score.correct}/${score.answered} correct`}
                {score.answered === mcqTotal && mcqTotal > 0 && (score.correct === mcqTotal ? ' · perfect! 🎉' : '')}
              </span>
            </div>
          );
          quizHeadingShown = true;
          return (
            <div key={i}>
              {heading}
              <MCQBlock {...block} number={mcqNumber} onAnswered={onAnswered} />
            </div>
          );
        }
        const Component = BLOCKS[block.type];
        return Component ? <Component key={i} {...block} /> : null; // unknown types are skipped
      })}
    </div>
  );
}
