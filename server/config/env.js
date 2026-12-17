import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const bool = (value) => String(value).toLowerCase() === 'true';

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/text-to-learn',

  // Comma-separated list of allowed frontend origins, e.g. "http://localhost:5173,https://my-app.vercel.app"
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),

  auth0: {
    issuerBaseURL: process.env.AUTH0_ISSUER || '',
    audience: process.env.AUTH0_AUDIENCE || '',
  },

  // Local-only escape hatch so the app can run before Auth0 is configured.
  // Ignored in production, see middlewares/auth.js.
  authDisabled: bool(process.env.AUTH_DISABLED),

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    textModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
    ttsModel: process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts',
    ttsVoice: process.env.GEMINI_TTS_VOICE || 'Kore',
  },

  youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
};

// "template" mode uses the built-in rule-based generator (allowed by the brief)
// so the app still works end to end without an AI key.
export const aiMode = env.gemini.apiKey ? 'gemini' : 'template';
