// Vercel serverless entry — the same Express app, with a cached DB connect
// so warm lambdas reuse the mongoose connection.
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { seedIfEmpty } = require('../src/seed/seed');

let ready = null;

async function ensureReady() {
  if (!ready) ready = connectDB();
  await ready;
  // Vercel's serverless entry used to never seed, so a freshly created hosted
  // DB was left empty (homepage stats = 0, AAYANSH/gallery/events all blank).
  // seedIfEmpty() only writes when the DB is empty, so cold starts are no-ops
  // once data exists.
  await seedIfEmpty();
}

async function handler(req, res) {
  try {
    await ensureReady();
  } catch (e) {
    ready = null;
    res.status(500).json({ message: 'Database unavailable' });
    return;
  }
  return app(req, res);
}

module.exports = handler;
