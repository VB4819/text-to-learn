import { auth } from 'express-oauth2-jwt-bearer';
import { env } from '../config/env.js';
import { TtlCache } from '../utils/ttlCache.js';

const DEV_USER = { sub: 'dev|local-user', email: 'dev@localhost', name: 'Local Developer' };
const profileCache = new TtlCache({ ttlMs: 15 * 60 * 1000, maxEntries: 1000 });

const devBypassAllowed = env.authDisabled && !env.isProduction;

if (env.authDisabled && env.isProduction) {
  console.warn('[auth] AUTH_DISABLED is ignored in production.');
}
if (!devBypassAllowed && (!env.auth0.issuerBaseURL || !env.auth0.audience)) {
  throw new Error('AUTH0_ISSUER and AUTH0_AUDIENCE must be set (or AUTH_DISABLED=true for local dev).');
}

/** Verifies the `Authorization: Bearer <access_token>` JWT against Auth0's JWKS. */
const checkJwt = devBypassAllowed
  ? (_req, _res, next) => next()
  : auth({
      issuerBaseURL: env.auth0.issuerBaseURL,
      audience: env.auth0.audience,
      tokenSigningAlg: 'RS256',
    });

/**
 * Attaches { sub, email, name } to req.user.
 * Email/name come from Auth0's /userinfo (cached) because access tokens
 * usually carry only `sub`. If /userinfo fails we still have `sub`.
 */
async function attachUser(req, _res, next) {
  if (devBypassAllowed) {
    req.user = DEV_USER;
    return next();
  }

  const sub = req.auth?.payload?.sub;
  if (!sub) return next(Object.assign(new Error('Invalid token: missing subject'), { statusCode: 401 }));

  let profile = profileCache.get(sub);
  if (!profile) {
    profile = { sub };
    try {
      const base = env.auth0.issuerBaseURL.replace(/\/$/, '');
      const res = await fetch(`${base}/userinfo`, {
        headers: { Authorization: req.headers.authorization },
      });
      if (res.ok) {
        const info = await res.json();
        profile = { sub, email: info.email, name: info.name };
      }
    } catch {
      // non-fatal
    }
    profileCache.set(sub, profile);
  }

  req.user = profile;
  next();
}

export const requireAuth = [checkJwt, attachUser];
export const authMode = devBypassAllowed ? 'dev-bypass' : 'auth0';
