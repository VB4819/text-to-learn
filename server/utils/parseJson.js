/**
 * LLMs sometimes wrap JSON in ```json fences or add a sentence before/after it,
 * even when told not to. This pulls out the first complete JSON object/array.
 */
export function extractJson(raw) {
  if (raw == null) throw new Error('Empty AI response');
  let text = String(raw).trim();

  // Strip Markdown code fences
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  try {
    return JSON.parse(text);
  } catch {
    // fall through to bracket scanning
  }

  const start = text.search(/[[{]/);
  if (start === -1) throw new Error('No JSON found in AI response');

  const open = text[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        const candidate = text.slice(start, i + 1).replace(/,\s*([}\]])/g, '$1'); // trailing commas
        return JSON.parse(candidate);
      }
    }
  }
  throw new Error('Unterminated JSON in AI response');
}
