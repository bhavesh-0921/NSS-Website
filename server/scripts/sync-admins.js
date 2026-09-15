/**
 * Makes ADMIN_EMAILS the single source of truth for the `admin` role in an
 * EXISTING database — needed because login only ever promotes: an account that
 * was made admin earlier (seeded demo admin, an old teammate) would otherwise
 * keep admin forever.
 *
 *   promote → every email in ADMIN_EMAILS that is not admin yet
 *   demote  → every admin whose email is NOT in ADMIN_EMAILS (back to student)
 *
 * Usage (from /server):
 *   npm run sync-admins                       # uses ADMIN_EMAILS from .env
 *   npm run sync-admins -- someone@x.com      # uses the given email(s) instead
 *
 * Point it at a real database with MONGODB_URI (+ USE_MEMORY_DB=false) in
 * server/.env, e.g. the Atlas connection string used by the deployed API.
 */
const mongoose = require('mongoose');
const env = require('../src/config/env');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');

async function main() {
  const cliEmails = process.argv
    .slice(2)
    .filter((a) => !a.startsWith('-'))
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const allowlist = cliEmails.length ? cliEmails : env.ADMIN_EMAILS;

  if (!allowlist.length) {
    console.error('No admin emails given. Set ADMIN_EMAILS in server/.env or pass emails as arguments.');
    process.exit(1);
  }

  await connectDB();
  console.log(`[sync-admins] database: ${mongoose.connection.name}`);
  console.log(`[sync-admins] admin allowlist: ${allowlist.join(', ')}\n`);

  let promoted = 0;
  let demoted = 0;
  let created = 0;

  // Promote everyone on the list (creating a minimal profile if they never
  // signed in — an invited admin can then sign in with Google and own it).
  for (const email of allowlist) {
    const user = await User.findOne({ email });
    if (!user) {
      await User.create({ email, name: email.split('@')[0], role: 'admin' });
      created += 1;
      console.log(`  created  ${email} → admin`);
      continue;
    }
    if (user.role !== 'admin') {
      const previousRole = user.role;
      user.role = 'admin';
      await user.save();
      promoted += 1;
      console.log(`  promoted ${email} (was ${previousRole}) → admin`);
    } else {
      console.log(`  kept     ${email} → admin`);
    }
  }

  // Demote any other admin.
  const others = await User.find({ role: 'admin', email: { $nin: allowlist } });
  for (const user of others) {
    user.role = 'student';
    await user.save();
    demoted += 1;
    console.log(`  demoted  ${user.email} → student`);
  }

  const admins = await User.find({ role: 'admin' }).select('email').lean();
  console.log(
    `\n[sync-admins] done — created ${created}, promoted ${promoted}, demoted ${demoted}. ` +
      `Admins now: ${admins.map((a) => a.email).join(', ') || 'none'}`
  );
  await mongoose.connection.close();
  process.exit(0);
}

main().catch(async (e) => {
  console.error('[sync-admins] failed:', e.message);
  try {
    await mongoose.connection.close();
  } catch {
    // ignore
  }
  process.exit(1);
});