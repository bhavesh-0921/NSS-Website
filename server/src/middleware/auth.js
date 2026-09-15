const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

// Resolves the signed-in user (if any) from the httpOnly cookie or Bearer token.
// Runs on every request; a bad/expired token simply means "anonymous".
async function attachUser(req, _res, next) {
  try {
    const token =
      req.cookies?.[env.COOKIE_NAME] || (req.headers.authorization || '').replace(/^Bearer /, '');
    if (token) {
      const payload = jwt.verify(token, env.JWT_SECRET);
      const user = await User.findById(payload.sub);
      if (user) req.user = user;
    }
  } catch {
    // invalid or expired token → treat as anonymous
  }
  next();
}

function requireAuth(req, _res, next) {
  if (!req.user) return next(ApiError.unauthorized());
  next();
}

// Authorization happens here, server-side, based on the DB role — never on
// anything the client sends.
function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden(`This action requires one of: ${roles.join(', ')}`));
    }
    next();
  };
}

function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

// Session cookie options. Split-domain deploys (the UI and the API are separate
// Vercel projects on different hosts, and browsers treat every *.vercel.app host
// as its own site) need SameSite=None or the cookie is never sent back on the
// cross-site fetch — the user would "log in" and immediately look logged out.
// Same-origin deploys are better served by the stricter Lax.
//
// This is decided from the actual request (Origin vs Host + HTTPS) rather than
// NODE_ENV, so both topologies work without any extra configuration and local
// dev over http://localhost keeps a Lax cookie.
function cookieOptions(req) {
  const secure = Boolean(req.secure) || String(req.get('x-forwarded-proto') || '').split(',')[0].trim() === 'https';
  let sameSite = 'lax';
  const origin = req.get('origin') || '';
  if (origin) {
    try {
      sameSite = new URL(origin).host === req.get('host') ? 'lax' : 'none';
    } catch {
      sameSite = 'none';
    }
  }
  // Browsers reject SameSite=None without Secure, so never pair them loosely.
  if (sameSite === 'none' && !secure) sameSite = 'lax';
  return { httpOnly: true, sameSite, secure, path: '/' };
}

function setAuthCookie(req, res, token) {
  res.cookie(env.COOKIE_NAME, token, { ...cookieOptions(req), maxAge: 7 * 24 * 60 * 60 * 1000 });
}

function clearAuthCookie(req, res) {
  res.clearCookie(env.COOKIE_NAME, cookieOptions(req));
}

module.exports = { attachUser, requireAuth, requireRole, signToken, setAuthCookie, clearAuthCookie };
