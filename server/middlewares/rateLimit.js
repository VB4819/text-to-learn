import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

// Per-user when logged in; otherwise per IP (ipKeyGenerator groups IPv6 /56 ranges)
const keyByUser = (req) => req.user?.sub || ipKeyGenerator(req.ip);

/** Course generation is the expensive call: cap it per user. */
export const generationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 15,
  keyGenerator: keyByUser,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Generation limit reached (15 per hour). Please try again later.' },
});

export const audioLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: keyByUser,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Audio limit reached (20 per hour). Please try again later.' },
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
