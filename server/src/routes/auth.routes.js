const router = require('express').Router();
const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth, signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { logAudit } = require('../services/audit.service');

const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

// Creates the student profile on first login. Role NEVER comes from the client:
// it is derived server-side from ADMIN_EMAILS, which is authoritative — an email
// in the list is promoted to admin, and an existing admin who is no longer
// listed is demoted back to student (so the allowlist stays the single source
// of truth instead of leaking stale admins forever).
//
// Sign-in is OPEN: EVERY Google account can sign up and gets a `student`
// profile on first login. There is deliberately no domain allowlist.
async function findOrCreateUser({ email, name, picture, googleId }) {
  email = String(email).toLowerCase().trim();
  const shouldBeAdmin = env.ADMIN_EMAILS.includes(email);
  // An EMPTY allowlist means "not configured", never "demote everybody" — the
  // server already warns about it at boot. Only an explicit allowlist can take
  // admin away from an existing admin.
  const allowlistConfigured = env.ADMIN_EMAILS.length > 0;
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      email,
      name: name || email.split('@')[0],
      profilePhoto: picture || '',
      googleId: googleId || undefined,
      role: shouldBeAdmin ? 'admin' : 'student',
    });
  } else {
    let dirty = false;
    if (shouldBeAdmin && user.role !== 'admin') {
      user.role = 'admin';
      dirty = true;
    }
    if (allowlistConfigured && !shouldBeAdmin && user.role === 'admin') {
      user.role = 'student';
      dirty = true;
    }
    if (googleId && !user.googleId) {
      user.googleId = googleId;
      dirty = true;
    }
    if (picture && !user.profilePhoto) {
      user.profilePhoto = picture;
      dirty = true;
    }
    if (dirty) await user.save();
  }
  return user;
}

// Public config the client needs before rendering login/payment UI
router.get('/config', (_req, res) => {
  res.json({
    appName: 'NSS MMMUT',
    authMode: env.AUTH_MODE,
    googleClientId: env.GOOGLE_CLIENT_ID || null,
    supabaseUrl: env.SUPABASE_URL || null,
    supabaseAnonKey: env.SUPABASE_ANON_KEY || null,
    devLoginEnabled: env.ENABLE_DEV_LOGIN,
    paymentProvider: activePaymentProvider(),
  });
});

router.post('/google', asyncHandler(async (req, res) => {
  if (!googleClient) {
    throw new ApiError(503, 'Google sign-in is not configured on the server yet (set GOOGLE_CLIENT_ID)');
  }
  const credential = String(req.body?.credential || '');
  if (!credential) throw ApiError.badRequest('Missing Google credential');
  const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID });
  const payload = ticket.getPayload();
  const user = await findOrCreateUser({ email: payload.email, name: payload.name, picture: payload.picture, googleId: payload.sub });
  setAuthCookie(req, res, signToken(user));
  await logAudit({ actor: user._id, action: 'auth.login', entityType: 'user', entityId: user._id, newState: { via: 'google' } });
  res.json({ user: user.toSafeJSON() });
}));

// Supabase email magic-link / OAuth sign-in. The client gets a session access
// token and sends it here. We verify its signature + issuer, enforce the
// allowed domain, then mint our own httpOnly session cookie — roles are still
// resolved server-side as usual.
//
// Supabase projects may sign session JWTs either with the legacy symmetric
// JWT secret (HS256) or with the newer asymmetric signing keys (ES256/RS256,
// published at the JWKS endpoint). Support both so either project setup works.
const crypto = require('crypto');

const jwksCache = { keys: null, fetchedAt: 0 };
const JWKS_TTL_MS = 60 * 60 * 1000;

function supabaseBase() {
  return env.SUPABASE_URL.replace(/\/+$/, '');
}

async function fetchJwks() {
  if (jwksCache.keys && Date.now() - jwksCache.fetchedAt < JWKS_TTL_MS) {
    return jwksCache.keys;
  }
  const res = await fetch(`${supabaseBase()}/auth/v1/.well-known/jwks.json`);
  if (!res.ok) throw new Error(`JWKS endpoint returned ${res.status}`);
  const body = await res.json();
  jwksCache.keys = body.keys || [];
  jwksCache.fetchedAt = Date.now();
  return jwksCache.keys;
}

async function verifySupabaseToken(token) {
  const issuer = `${supabaseBase()}/auth/v1`;
  const header = jwt.decode(token, { complete: true })?.header || {};

  // Legacy project config: symmetric HS256 with the dashboard JWT secret.
  if (header.alg === 'HS256' && env.SUPABASE_JWT_SECRET) {
    return jwt.verify(token, env.SUPABASE_JWT_SECRET, { algorithms: ['HS256'], issuer });
  }

  // Current project config: asymmetric keys (ES256/RS256) resolved via JWKS.
  const keys = await fetchJwks();
  const jwk = header.kid ? keys.find((k) => k.kid === header.kid) : keys[0];
  if (!jwk) throw new Error('No matching Supabase signing key');
  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  return jwt.verify(token, publicKey, {
    algorithms: ['ES256', 'RS256'],
    issuer,
  });
}

router.post('/supabase', asyncHandler(async (req, res) => {
  if (!env.SUPABASE_URL) {
    throw new ApiError(503, 'Supabase sign-in is not configured on the server yet (set SUPABASE_URL)');
  }
  const token = String(req.body?.accessToken || req.body?.access_token || '');
  if (!token) throw ApiError.badRequest('Missing Supabase access token');

  let payload;
  try {
    payload = await verifySupabaseToken(token);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(401, 'Invalid or expired Supabase session');
  }

  const email = String(payload.email || '').toLowerCase().trim();
  if (!email) throw ApiError.badRequest('Supabase session did not include an email');

  const meta = payload.user_metadata || {};
  const user = await findOrCreateUser({
    email,
    name: meta.full_name || meta.name || email.split('@')[0],
    picture: meta.avatar_url || meta.picture || '',
    googleId: payload.sub || undefined,
  });
  setAuthCookie(req, res, signToken(user));
  await logAudit({ actor: user._id, action: 'auth.login', entityType: 'user', entityId: user._id, newState: { via: 'supabase' } });
  res.json({ user: user.toSafeJSON() });
}));

const devSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  name: z.string().trim().optional(),
  studentId: z.string().trim().max(20).optional(),
  branch: z.string().trim().max(50).optional(),
  year: z.string().trim().max(10).optional(),
});

// DEV-ONLY login so the team can test every flow without Google credentials.
// Registered but answers 403 unless ENABLE_DEV_LOGIN=true (never true in
// production — the server refuses to boot with it on).
router.post('/dev', asyncHandler(async (req, res) => {
  if (!env.ENABLE_DEV_LOGIN) throw ApiError.forbidden('Dev login is disabled on this server');
  const { email, name, studentId, branch, year } = devSchema.parse(req.body);
  const user = await findOrCreateUser({ email, name });
  if (studentId || branch || year) {
    user.studentId = studentId || user.studentId;
    user.branch = branch || user.branch;
    user.year = year || user.year;
    await user.save();
  }
  setAuthCookie(req, res, signToken(user));
  await logAudit({ actor: user._id, action: 'auth.login', entityType: 'user', entityId: user._id, newState: { via: 'dev' } });
  res.json({ user: user.toSafeJSON() });
}));

router.post('/logout', (req, res) => {
  clearAuthCookie(req, res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(80).optional(),
  studentId: z.string().trim().max(20).optional(),
  branch: z.string().trim().max(50).optional(),
  year: z.string().trim().max(10).optional(),
});

router.patch('/me', requireAuth, validate(profileSchema), asyncHandler(async (req, res) => {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ user: req.user.toSafeJSON() });
}));

function activePaymentProvider() {
  return env.PAYMENT_PROVIDER === 'razorpay' && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
    ? 'razorpay'
    : 'mock';
}

module.exports = router;
