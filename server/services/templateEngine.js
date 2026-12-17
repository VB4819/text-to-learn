/**
 * Rule-based generator (the brief allows "a rule-based template engine").
 * Used automatically when GEMINI_API_KEY is not set, so the full app can be
 * run, demoed and tested without any AI credentials.
 */

const titleCase = (s) =>
  s
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export function templateOutline(topic) {
  const full = titleCase(topic);
  // "Intro to React Hooks" -> subject "React Hooks"
  const t = full.replace(/^(intro|introduction)\s+to\s+/i, '') || full;
  return {
    title: `Introduction to ${t}`,
    description: `A structured, beginner-friendly course on ${t}. It starts with the core ideas, builds up the key concepts step by step, and finishes with practical application and next steps.`,
    tags: t
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2)
      .slice(0, 4)
      .concat('self-paced'),
    modules: [
      {
        title: `Getting Started with ${t}`,
        lessons: [`What is ${t}?`, `Why ${t} Matters`, `Key Terminology in ${t}`],
      },
      {
        title: `Core Concepts of ${t}`,
        lessons: [
          `Fundamental Principles of ${t}`,
          `How ${t} Works Step by Step`,
          `Common Patterns in ${t}`,
          `Common Mistakes to Avoid`,
        ],
      },
      {
        title: `Applying ${t} in Practice`,
        lessons: [
          `A Worked Example of ${t}`,
          `Tools and Resources for ${t}`,
          `Best Practices for ${t}`,
        ],
      },
      {
        title: `Going Further with ${t}`,
        lessons: [`Advanced Ideas in ${t}`, `Real-World Use Cases`, `Your Learning Roadmap`],
      },
    ],
  };
}

const looksTechnical = (s) =>
  /\b(code|program|python|java|javascript|react|node|sql|api|algorithm|data|web|css|html|git|docker|machine learning|ai)\b/i.test(
    s
  );

export function templateLesson(courseTitle, moduleTitle, lessonTitle) {
  const content = [
    { type: 'heading', text: lessonTitle },
    {
      type: 'paragraph',
      text: `This lesson is part of "${moduleTitle}" in the course "${courseTitle}". It introduces ${lessonTitle.toLowerCase()} and explains where it fits in the bigger picture, so you can connect it to what you already know before going deeper.`,
    },
    { type: 'heading', text: 'Key ideas' },
    {
      type: 'paragraph',
      text: `Start by identifying the core idea behind ${lessonTitle.toLowerCase()}. Ask what problem it solves, what its main parts are, and how those parts interact. Writing a one-line definition in your own words is a quick check of understanding.`,
    },
    {
      type: 'paragraph',
      text: `Next, work through a small, concrete example. Examples turn abstract definitions into something you can reason about, and they reveal edge cases that a definition alone hides.`,
    },
  ];

  if (looksTechnical(`${courseTitle} ${lessonTitle}`)) {
    content.push({
      type: 'code',
      language: 'javascript',
      text: `// Template mode example: replace with a real snippet\nfunction explain(topic) {\n  return \`Today we are learning: \${topic}\`;\n}\n\nconsole.log(explain(${JSON.stringify(lessonTitle)}));`,
    });
  }

  content.push(
    { type: 'video', query: `${lessonTitle} ${courseTitle} explained` },
    {
      type: 'mcq',
      question: `What is the best first step when learning "${lessonTitle}"?`,
      options: [
        'Memorise every detail immediately',
        'Understand the core idea and the problem it solves',
        'Skip straight to advanced topics',
        'Avoid examples until the end',
      ],
      answer: 1,
      explanation: 'Grasping the core idea first gives you a frame to hang the details on.',
    },
    {
      type: 'mcq',
      question: 'Why are concrete examples useful?',
      options: [
        'They replace the need for definitions',
        'They make abstract ideas tangible and reveal edge cases',
        'They are only useful for experts',
        'They slow learning down',
      ],
      answer: 1,
      explanation: 'Examples ground abstract ideas and expose cases a definition alone hides.',
    },
    {
      type: 'mcq',
      question: 'What is a quick way to check your understanding?',
      options: [
        'Re-read the lesson title',
        'Explain the idea in one line in your own words',
        'Copy the definition word for word',
        'Move on to the next lesson',
      ],
      answer: 1,
      explanation: 'Restating an idea in your own words shows you have actually understood it.',
    },
    {
      type: 'mcq',
      question: `Which module does "${lessonTitle}" belong to?`,
      options: [moduleTitle, 'None of the modules', 'The final quiz', 'An optional appendix'],
      answer: 0,
      explanation: `This lesson is part of "${moduleTitle}".`,
    }
  );

  return {
    title: lessonTitle,
    objectives: [
      `Understand the core idea behind ${lessonTitle.toLowerCase()}`,
      'Identify its key components and how they interact',
      'Apply the idea to a small, concrete example',
    ],
    content,
  };
}

export function templateHinglish(lessonTitle) {
  return `Namaste! Aaj hum "${lessonTitle}" ke baare mein seekhenge. Sabse pehle hum samjhenge ki iska core idea kya hai aur yeh kaunsi problem solve karta hai. Phir ek chhote se example ke through dekhenge ki yeh practically kaise kaam karta hai. Last mein kuch quiz questions hain, unhe zaroor try karna. Chaliye shuru karte hain!`;
}
