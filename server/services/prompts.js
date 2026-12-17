import { LIMITS } from '../utils/aiSchemas.js';

/** Milestone 8: prompt for the course outline (titles only, cheap). */
export function generateCoursePrompt(topic) {
  return `You are an expert curriculum designer.
Create a structured online course for the topic: "${topic}".

Requirements:
- ${LIMITS.modules.min} to ${LIMITS.modules.max} modules that progress from foundational to advanced concepts.
- Each module has ${LIMITS.lessons.min} to ${LIMITS.lessons.max} lesson titles.
- Together the lessons must cover the essential subtopics of "${topic}" without overlap.
- Titles are short and specific (under 70 characters).
- 3 to 6 lowercase tags for categorisation.

Return RAW JSON ONLY (no Markdown, no explanation) with exactly this shape:
{
  "title": "string",
  "description": "2-3 sentence course description",
  "tags": ["string"],
  "modules": [
    { "title": "string", "lessons": ["lesson title", "lesson title"] }
  ]
}`;
}

/** Milestone 8: prompt for one lesson's full content. */
export function generateLessonPrompt(courseTitle, moduleTitle, lessonTitle) {
  return `You are an expert teacher writing one lesson of an online course.

Course: "${courseTitle}"
Module: "${moduleTitle}"
Lesson: "${lessonTitle}"

Write a clear, accurate, beginner-friendly lesson. Rules:
- Include 3 to 5 learning objectives, each starting with a verb ("Understand...", "Identify...", "Apply...").
- Teach with "heading" and "paragraph" blocks (paragraphs of 60-150 words; use concrete examples).
- Include a "code" block ONLY if code is genuinely relevant to this lesson. Otherwise omit it.
- Include exactly one "video" block with a YouTube SEARCH QUERY (not a URL) that would find a good explainer.
- End with ${LIMITS.mcqs.min} to ${LIMITS.mcqs.max} "mcq" blocks. "answer" is the 0-based index of the correct option. Give a one-sentence "explanation" of why it is correct.

Return RAW JSON ONLY (no Markdown fences, no extra text) with exactly this shape:
{
  "title": "${lessonTitle}",
  "objectives": ["string"],
  "content": [
    { "type": "heading", "text": "string" },
    { "type": "paragraph", "text": "string" },
    { "type": "code", "language": "python", "text": "string" },
    { "type": "video", "query": "string" },
    { "type": "mcq", "question": "string", "options": ["a", "b", "c", "d"], "answer": 1, "explanation": "string" }
  ]
}`;
}

/** Milestone 10: English lesson text -> conversational Hinglish script for TTS. */
export function generateHinglishPrompt(lessonTitle, englishText) {
  return `Translate the following lesson into natural, conversational Hinglish
(Hindi written in Roman/Latin script, mixed with common English technical words),
the way a friendly Indian teacher would explain it to a student with partial English fluency.

Rules:
- Keep technical terms (e.g. "function", "database", "API") in English.
- Do not read out code character by character; briefly describe what the code does instead.
- Keep it under 350 words so it can be narrated in about two minutes.
- Return plain text only. No Markdown, no headings, no lists.

Lesson title: ${lessonTitle}

Lesson:
${englishText}`;
}
