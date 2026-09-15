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

function setAuthCookie(res, token) {
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    // Production UI and API live on different domains (Vercel), so the cookie
    // must be SameSite=None to be sent on cross-site requests. Dev (same-origin
    // Vite proxy) uses Lax, which is the safer default.
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(env.COOKIE_NAME, {
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

module.exports = { attachUser, requireAuth, requireRole, signToken, setAuthCookie, clearAuthCookie };
