// Single-project Vercel entry. Serves both the React site (client/dist, via the
// static build) and the Express API at /api/* (this serverless handler).
//
// The Express source stays in server/ so this handler just boots it after
// connecting + auto-seeding the (shared, persistent Atlas) database.
const app = require('../server/src/app');
const { connectDB } = require('../server/src/config/db');
const { seedIfEmpty } = require('../server/src/seed/seed');

let ready = null;

async function ensureReady() {
  if (!ready) ready = connectDB();
  await ready;
  // No-op once the DB is non-empty, so repeated cold starts are cheap.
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