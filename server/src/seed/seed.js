/**
 * Seeds ONLY the system configuration the platform needs to run:
 * the point rules that convert verified activities into a student's score.
 *
 * There is intentionally NO demo data here. Everything else - users,
 * campaigns, events, contributions, media, reports and platform statistics -
 * starts empty and is created by the admin team through the Admin dashboard.
 *
 * The first admin is identified by the ADMIN_EMAILS allowlist: anyone signing
 * in (Google/Supabase) with an allowlisted email is created/promoted as
 * admin automatically. No seeded admin account is needed.
 *
 * Usage (from /server):
 *   npm run seed            -> seeds point rules only (if DB is empty)
 *   npm run seed -- --fresh -> drops EVERYTHING and re-seeds point rules
 *   npm run purge           -> removes all demo/sample data from an existing DB
 *                              (keeps point rules, site settings and admins)
 */
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const PointRule = require('../models/PointRule');

async function seedPointRules() {
  const existing = await PointRule.countDocuments();
  if (existing > 0) {
    console.log('[seed] point rules already present - skipping');
    return false;
  }
  await PointRule.create([
    { actionType: 'blood_donation', points: 50, description: 'Verified blood donation at an NSS camp' },
    { actionType: 'campaign_volunteer', points: 30, description: 'Volunteering in a campaign (collection, packing, distribution...)' },
    { actionType: 'campaign_contribution', points: 25, description: 'A verified contribution to an NSS campaign' },
    { actionType: 'event_participation', points: 20, description: 'Verified participation in an NSS event' },
    { actionType: 'influence', points: 10, description: 'Your referral completed a verified action' },
    { actionType: 'manual', points: 0, description: 'Manually awarded by NSS core (rare)', active: false },
  ]);
  console.log('[seed] point rules created');
  return true;
}

async function runSeed({ fresh = false } = {}) {
  if (fresh) {
    await mongoose.connection.dropDatabase();
    console.log('[seed] database dropped');
  }
  await seedPointRules();
  const counts = {
    users: await User.countDocuments(),
    pointRules: await PointRule.countDocuments(),
  };
  console.log('[seed] done:', JSON.stringify(counts));
  return true;
}

/** Removes all sample/demo data from an existing database. Keeps:
 *  - PointRule (system config)
 *  - Setting documents (Admin -> Site Content / verified statistics the team
 *    has saved themselves - pass --hard to clear those too)
 *  - admin accounts whose email is in the ADMIN_EMAILS allowlist
 *  Everything else (demo users, campaigns, events, contributions, media,
 *  reports, referrals, recognitions, impact records, audit logs) is deleted. */
async function purgeDemoData({ hard = false } = {}) {
  const collections = ['campaigns', 'events', 'donations', 'contributions', 'registrations', 'impactrecords', 'recognitions', 'referrals', 'media', 'reports', 'auditlogs'];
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

/** Auto-seed on first boot: only makes sure point rules exist. Never creates
 *  demo content. Safe to call on every cold start. */
async function seedIfEmpty() {
  return seedPointRules();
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
