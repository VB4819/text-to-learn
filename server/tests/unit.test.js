import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractJson } from '../utils/parseJson.js';
import { normalizeOutline, normalizeLesson, normalizeBlock } from '../utils/aiSchemas.js';
import { templateOutline, templateLesson } from '../services/templateEngine.js';
import { pcmToWav } from '../utils/wav.js';
import { TtlCache } from '../utils/ttlCache.js';

test('extractJson handles fences, prose and trailing commas', () => {
  assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
  assert.deepEqual(extractJson('```json\n{"a": [1,2]}\n```'), { a: [1, 2] });
  assert.deepEqual(extractJson('Sure! Here you go: {"a": "}{", "b": 2,} Hope it helps'), { a: '}{', b: 2 });
  assert.throws(() => extractJson('no json here'));
});

test('normalizeOutline trims extras and rejects thin outlines', () => {
  const lessons = ['a', 'b', 'c', 'd', 'e', 'f'];
  const out = normalizeOutline({
    title: 'T',
    tags: ['React', 'react', 'Hooks'],
    modules: Array.from({ length: 8 }, (_, i) => ({ title: `M${i}`, lessons })),
  });
  assert.equal(out.modules.length, 6);
  assert.equal(out.modules[0].lessons.length, 5);
  assert.deepEqual(out.tags, ['react', 'hooks']);

  assert.throws(() => normalizeOutline({ title: 'T', modules: [{ title: 'M', lessons }] }));
  assert.throws(() =>
    normalizeOutline({ title: 'T', modules: Array(3).fill({ title: 'M', lessons: ['a'] }) })
  );
});

test('normalizeBlock fixes common model mistakes and drops junk', () => {
  assert.deepEqual(normalizeBlock({ type: 'Video', searchQuery: 'react hooks' }), {
    type: 'video',
    query: 'react hooks',
  });
  assert.equal(
    normalizeBlock({ type: 'mcq', question: 'q', options: ['x', 'y'], answer: 'y' }).answer,
    1
  );
  assert.equal(normalizeBlock({ type: 'mcq', question: 'q', options: ['x', 'y'], answer: 5 }), null);
  assert.equal(normalizeBlock({ type: 'banner', text: 'hi' }), null);
  assert.equal(normalizeBlock('nope'), null);
});

test('normalizeLesson moves MCQs to the end and caps them', () => {
  const mcq = { type: 'mcq', question: 'q', options: ['a', 'b'], answer: 0 };
  const out = normalizeLesson({
    objectives: ['Understand x'],
    content: [mcq, { type: 'paragraph', text: 'p' }, mcq, mcq, mcq, mcq, mcq, { type: 'heading', text: 'h' }],
  });
  assert.equal(out.content[0].type, 'paragraph');
  assert.equal(out.content.filter((b) => b.type === 'mcq').length, 5);
  assert.equal(out.content.at(-1).type, 'mcq');
  assert.throws(() => normalizeLesson({ content: [mcq] }));
});

test('template engine output passes the same validation as AI output', () => {
  const outline = normalizeOutline(templateOutline('react hooks'));
  assert.ok(outline.modules.length >= 3);
  const lesson = normalizeLesson(templateLesson(outline.title, outline.modules[0].title, 'What is React?'));
  assert.ok(lesson.objectives.length >= 3);
  assert.ok(lesson.content.some((b) => b.type === 'code'));
  assert.ok(lesson.content.some((b) => b.type === 'video'));
  assert.ok(lesson.content.filter((b) => b.type === 'mcq').length >= 4);
});

test('pcmToWav writes a valid RIFF header', () => {
  const wav = pcmToWav(Buffer.alloc(480));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.equal(wav.readUInt32LE(40), 480);
  assert.equal(wav.length, 524);
});

test('TtlCache evicts oldest and expires entries', async () => {
  const c = new TtlCache({ ttlMs: 20, maxEntries: 2 });
  c.set('a', 1);
  c.set('b', 2);
  c.set('c', 3);
  assert.equal(c.get('a'), undefined);
  assert.equal(c.get('c'), 3);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(c.get('c'), undefined);
});
