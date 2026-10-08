/**
 * There is NO seed data any more.
 *
 * The points/leaderboard/achievement system was retired, which removed the
 * last piece of system configuration this file used to install (the point
 * rules). Everything on the platform now starts empty and is created by the
 * admin team through the Admin dashboard, or by `npm run seed:aayansh` for the
 * AAYANSH'26 donation drive specifically.
 *
 * The first admin is identified by the ADMIN_EMAILS allowlist: anyone signing
 * in (Google/Supabase) with an allowlisted email is created/promoted as
 * admin automatically. No seeded admin account is needed.
 *
 * `seedIfEmpty()` stays because the Vercel serverless entry calls it on every
 * cold start; it is now simply a no-op that reports what is in the database.
 *
 * Usage (from /server):
 *   npm run seed                -> no-op, prints a summary
 *   npm run seed -- --fresh     -> drops EVERYTHING (empty by design)
 *   npm run seed:aayansh        -> creates the AAYANSH'26 donation event
 *   npm run purge               -> removes all content from an existing DB
 *                                  (keeps site settings and admins)
 */
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const User = require('../models/User');

async function runSeed({ fresh = false } = {}) {
  if (fresh) {
    await mongoose.connection.dropDatabase();
    console.log('[seed] database dropped');
  }
  const counts = {
    users: await User.countDocuments(),
    events: await mongoose.connection.db.collection('events').countDocuments().catch(() => 0),
    donations: await mongoose.connection.db.collection('donations').countDocuments().catch(() => 0),
  };
  console.log('[seed] nothing to install - the platform starts empty by design.');
  console.log('[seed] current database:', JSON.stringify(counts));
  return true;
}

/** Removes all content from an existing database. Keeps:
 *  - Setting documents (Admin -> Site Content / verified statistics the team
 *    has saved themselves - pass --hard to clear those too)
 *  - admin accounts whose email is in the ADMIN_EMAILS allowlist
 *  Everything else (users, campaigns, events, donations, contributions,
 *  registrations, media, stored images, reports, audit logs) is deleted. */
async function purgeDemoData({ hard = false } = {}) {
  const collections = ['campaigns', 'events', 'donations', 'contributions', 'registrations', 'impactrecords', 'recognitions', 'referrals', 'media', 'images', 'reports', 'auditlogs'];
  const admins = env.ADMIN_EMAILS;
  for (const name of collections) {
    try {
      const result = await mongoose.connection.db.collection(name).deleteMany({});
      if (result.deletedCount) console.log(`[purge] ${name}: ${result.deletedCount} removed`);
    } catch {
      /* collection may not exist yet */
    }
  }
  const userFilter = admins.length ? { email: { $nin: admins } } : {};
  const users = await User.deleteMany(userFilter);
  console.log(`[purge] users: ${users.deletedCount} removed${admins.length ? ` (kept admins: ${admins.join(', ')})` : ''}`);
  if (hard) {
    const settings = await mongoose.connection.db.collection('settings').deleteMany({ key: 'stats' });
    if (settings.deletedCount) console.log(`[purge] settings(stats): ${settings.deletedCount} removed`);
  }
  console.log('[purge] done');
}

/** Auto-seed on first boot: nothing to install. Safe on every cold start. */
async function seedIfEmpty() {
  return true;
}

if (require.main === module) {
  (async () => {
    await connectDB();
    if (process.argv.includes('--purge')) {
      await purgeDemoData({ hard: process.argv.includes('--hard') });
    } else {
      const fresh = process.argv.includes('--fresh');
      await runSeed({ fresh });
      console.log('[seed] complete. If you used the in-memory DB, keep the server running to keep the data.');
    }
    process.exit(0);
  })().catch((e) => {
    console.error('[seed] failed:', e);
    process.exit(1);
  });
}

module.exports = { runSeed, seedIfEmpty, purgeDemoData };
