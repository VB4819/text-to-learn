/**
 * Minimal, safe inline formatting for AI text: **bold**, `code`, and newlines.
 * Builds React elements (never dangerouslySetInnerHTML), so model output can't inject HTML.
 */
export function renderInline(text = '', { codeClassName = '' } = {}) {
  return String(text)
    .split('\n')
    .flatMap((line, lineIdx, lines) => {
      const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={i} className={codeClassName}>
              {part.slice(1, -1)}
            </code>
          );
        }
        return part;
      });
      return lineIdx < lines.length - 1 ? [...parts, <br key={`br-${lineIdx}`} />] : parts;
    });
}

/** Plain-text version (used for PDF answer keys etc.). */
export const stripInline = (text = '') => String(text).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
