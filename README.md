# Text-to-Learn: AI-Powered Course Generator

Type a topic like *"Intro to React Hooks"* and get a complete online course: 3–6 modules, 3–5 lessons each, with learning objectives, explanations, code examples, an embedded YouTube video, quizzes, Hinglish audio narration and PDF export. Courses are saved to your account.

**Live demo:** https://text-to-learn-kappa-virid.vercel.app · **API:** https://text-to-learn-backend-2fdr.onrender.com/api/health · **Video walkthrough:** _add link_

## Features

| Feature | How it works |
| --- | --- |
| Prompt to course | Gemini generates a structured outline (strict JSON, validated with Zod) |
| Rich lessons | Headings, paragraphs, syntax-highlighted code, video, MCQs with explanations |
| Lazy lesson generation | Only the outline is generated up front; each lesson is written the first time it's opened, saving AI tokens and time |
| YouTube videos | The AI writes a *search query*; the backend finds an embeddable video (YouTube Data API v3, cached 24 h) |
| Hinglish audio | Gemini translates the lesson to Hinglish, then Gemini TTS narrates it (returned as `.wav`) |
| PDF download | html2canvas-pro + jsPDF, light or dark theme, page breaks between blocks, answer key |
| Secure login | Auth0 (OAuth 2.0 + JWT), refresh tokens for persistent sessions, per-user data |
| Template mode | With no `GEMINI_API_KEY`, a rule-based template engine generates courses so the app still runs end to end |

## Tech stack

- **Frontend:** React 19 + Vite, Tailwind CSS v4, React Router, Auth0 React SDK, axios, prism-react-renderer, jsPDF, html2canvas-pro
- **Backend:** Node.js + Express 5, MongoDB + Mongoose, express-oauth2-jwt-bearer, Zod, helmet, express-rate-limit
- **AI:** Google Gemini (`@google/genai`) for text, translation and TTS
- **Deploy:** Render (API), Vercel (frontend), GitHub Actions (CI)

## Architecture

```
React (Vercel)  ──Bearer JWT──▶  Express API (Render)  ──▶  MongoDB Atlas
     │                               │
     └── Auth0 login (redirect)      ├──▶ Gemini (outline, lessons, Hinglish, TTS)
                                     └──▶ YouTube Data API
```

**Generation pipeline**

1. `POST /api/courses/generate` → Gemini returns the outline JSON → validated → `Course`, `Module`s and `Lesson`s (titles only) saved.
2. Opening a lesson → `GET /api/courses/:id/modules/:m/lessons/:l` → if `isEnriched` is false, Gemini writes the lesson → validated → saved. Concurrent requests for the same lesson share one AI call.
3. AI output is never trusted as-is: `utils/parseJson.js` strips Markdown fences and stray text, `utils/aiSchemas.js` validates every block, fixes common mistakes (e.g. MCQ answer given as text instead of index) and drops invalid blocks. If validation fails, the model gets one retry with the error message.

```
project-root/
├── server/                     # Deployed to Render
│   ├── server.js               # Entry point (connect DB, start server)
│   ├── app.js                  # Express app (helmet, CORS, routes, errors)
│   ├── config/                 # env + MongoDB connection
│   ├── routes/                 # API endpoints
│   ├── controllers/            # Request handlers
│   ├── middlewares/            # Auth0 JWT, validation, rate limits, errors
│   ├── models/                 # Course, Module, Lesson (Mongoose)
│   ├── services/               # Gemini, prompts, template engine, YouTube, course logic
│   ├── utils/                  # JSON extraction, Zod schemas, WAV header, cache
│   └── tests/                  # node:test unit + API tests
└── client/                     # Deployed to Vercel
    └── src/
        ├── components/         # SidebarNavigation, PromptForm, LessonRenderer, LessonPDFExporter, ...
        │   └── blocks/         # HeadingBlock, ParagraphBlock, CodeBlock, VideoBlock, MCQBlock
        ├── pages/              # Home, CoursePage, LessonPage
        ├── context/            # Auth + courses state
        ├── hooks/              # useApi (adds token), useAsync, useTheme
        └── utils/
```

## API

All routes except `/api/health` need `Authorization: Bearer <access_token>`.

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | Status, AI mode, auth mode |
| POST | `/api/courses/generate` | `{ topic }` → new course (rate-limited 15/hour per user) |
| GET | `/api/courses` | Current user's courses |
| GET | `/api/courses/:id` | Course with modules and lesson titles |
| DELETE | `/api/courses/:id` | Delete course, its modules and lessons |
| GET | `/api/courses/:id/modules/:m/lessons/:l` | Lesson by position (generated on first open) + prev/next |
| GET | `/api/lessons/:id` | Lesson by id |
| POST | `/api/lessons/:id/regenerate` | Rewrite a lesson |
| GET | `/api/lessons/:id/hinglish` | `{ text }` Hinglish translation |
| POST | `/api/lessons/:id/hinglish-audio` | `{ voiceName? }` → `audio/wav` |
| GET | `/api/youtube?query=` | Best embeddable video for a query |

## Run locally

Requirements: Node 20+, a MongoDB database (free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or local `mongod`).

```bash
# 1. Backend
cd server
cp .env.example .env          # fill in MONGO_URI; set AUTH_DISABLED=true to skip Auth0 at first
npm install
npm run dev                   # http://localhost:5000/api/health

# 2. Frontend (new terminal)
cd client
cp .env.example .env          # leave VITE_AUTH0_DOMAIN empty to match AUTH_DISABLED=true
npm install
npm run dev                   # http://localhost:5173
```

With no `GEMINI_API_KEY` the app runs in **template mode**. Add a key from [Google AI Studio](https://aistudio.google.com/apikey) for real AI content and Hinglish audio, and a YouTube Data API key from Google Cloud Console for embedded videos.

### Auth0 setup

1. **APIs → Create API**: identifier e.g. `https://text-to-learn-api` (this is the *audience*), signing RS256. Under Settings, enable **Allow Offline Access** (for refresh tokens).
2. **Applications → Create Application → Single Page Application**. In its settings add `http://localhost:5173` (and later your Vercel URL) to **Allowed Callback URLs**, **Allowed Logout URLs** and **Allowed Web Origins**. Turn on **Refresh Token Rotation**.
3. Server `.env`: `AUTH0_ISSUER=https://<tenant>.auth0.com/`, `AUTH0_AUDIENCE=<identifier>`, `AUTH_DISABLED=false`.
4. Client `.env`: `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`.

## Tests

```bash
cd server
npm test                                            # unit + API tests (no DB needed)
MONGO_TEST_URI=mongodb://localhost:27017/ttl-test npm test   # also runs the full DB flow
```

CI (`.github/workflows/ci.yml`) runs the backend tests against a MongoDB service container and builds the frontend on every push and pull request.

## Deployment

**Backend on Render:** New → Blueprint → select this repo (uses `render.yaml`), or New Web Service with Root Directory `server`, build `npm ci`, start `node server.js`. Set `MONGO_URI`, `CLIENT_ORIGIN` (your Vercel URL), `AUTH0_ISSUER`, `AUTH0_AUDIENCE`, `GEMINI_API_KEY`, `YOUTUBE_API_KEY`. In Atlas, allow network access from Render (0.0.0.0/0 on the free tier).

**Frontend on Vercel:** Add New Project → this repo → Root Directory `client` (framework Vite). Set `VITE_API_URL` (Render URL), `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`. `vercel.json` rewrites all routes to `index.html` so deep links work. Then add the Vercel URL to Auth0's callback/logout/origin lists.

Both platforms redeploy automatically on push to `main`.

> Security note: API keys (Gemini, YouTube) live only on the server. Anything in a `VITE_*` variable is bundled into public JavaScript, so never put secrets there.

## Notes

- Gemini model names change over time; override with `GEMINI_MODEL` / `GEMINI_TTS_MODEL` if a default is retired.
- Render's free tier sleeps after inactivity, so the first request can take ~30 s.
- Git workflow: develop each milestone on a feature branch (`feat/auth0`, `feat/pdf-export`, ...) and merge via pull requests so CI runs on every change.
