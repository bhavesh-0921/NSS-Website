require('dotenv').config();

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 4000),
  MONGODB_URI: process.env.MONGODB_URI || '',
  USE_MEMORY_DB: process.env.USE_MEMORY_DB === 'true',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  COOKIE_NAME: 'nss_token',
  // The single source of truth for who is an admin. Sign-in itself is open to
  // every Google account (see the note below the AUTH_MODE block).
  ADMIN_EMAILS: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  // Supabase (email magic-link / OTP). URL + JWT secret enable it; anon key is
  // public and only used by the client to start an auth flow.
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
  SUPABASE_JWT_SECRET: process.env.SUPABASE_JWT_SECRET || '',
  ENABLE_DEV_LOGIN: process.env.ENABLE_DEV_LOGIN
    ? process.env.ENABLE_DEV_LOGIN === 'true'
    : process.env.NODE_ENV !== 'production',
  PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER || 'mock',
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  // Photo storage. Production sets all three so event photos and donor
  // snapshots land on Cloudinary (25 GB free) instead of MongoDB Atlas
  // (512 MB free); leave them empty in dev and the platform keeps using the
  // built-in Mongo image store with no configuration at all.
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

// CLIENT_ORIGIN may be a comma-separated list of origins (e.g. the Vercel UI
// domain + localhost for dev), or `*` to allow any origin (fine for the public,
// stateless read endpoints). CORS middleware reads this list.
const CLIENT_ORIGINS = (env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
env.CLIENT_ORIGINS = CLIENT_ORIGINS.includes('*') ? ['*'] : CLIENT_ORIGINS;

// Which sign-in the client should render. Prefer Supabase once configured
// (free email OTP), otherwise Google, otherwise nothing (dev-only fallback).
env.AUTH_MODE = env.SUPABASE_URL
  ? 'supabase'
  : env.GOOGLE_CLIENT_ID
    ? 'google'
    : '';

// Sign-in is OPEN to every Google account — there is deliberately no domain
// allowlist any more. The old ALLOWED_EMAIL_DOMAIN switch used to lock the
// portal to @mmmut.ac.in and silently rejected every other Google account, so
// it was removed from the code entirely. If a hosting dashboard still defines
// it, say so out loud instead of letting a dead variable look like a mystery.
const LEGACY_DOMAIN_VAR = String(process.env.ALLOWED_EMAIL_DOMAIN || '').trim();
if (LEGACY_DOMAIN_VAR) {
  console.warn(
    `[config] IGNORING legacy ALLOWED_EMAIL_DOMAIN=${LEGACY_DOMAIN_VAR} — sign-in is open to any Google account. ` +
      'Delete that variable from the hosting dashboard (Vercel → Settings → Environment Variables).'
  );
}
console.log(
  `[config] sign-in is open: any Google account can sign up. Admins (${env.ADMIN_EMAILS.join(', ') || 'none'}) come from ADMIN_EMAILS.`
);
env.CLOUDINARY_ENABLED = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);
console.log(
  env.CLOUDINARY_ENABLED
    ? `[config] photo store: Cloudinary (${env.CLOUDINARY_CLOUD_NAME})`
    : '[config] photo store: MongoDB — set CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET to use Cloudinary'
);
if (!env.ADMIN_EMAILS.length) {
  console.warn(
    '[config] WARNING: ADMIN_EMAILS is empty — nobody can sign in as admin, and existing admins are left as they are. ' +
      'Set ADMIN_EMAILS to the admin email address(es).'
  );
}

if (env.NODE_ENV === 'production') {
  if (env.JWT_SECRET === 'dev-only-secret-change-me') {
    throw new Error('JWT_SECRET must be set in production');
  }
  if (!env.MONGODB_URI && !env.USE_MEMORY_DB) {
    throw new Error('MONGODB_URI must be set in production');
  }
  if (env.ENABLE_DEV_LOGIN) {
    throw new Error('ENABLE_DEV_LOGIN must be false in production');
  }
}

module.exports = env;
