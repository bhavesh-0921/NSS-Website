/**
 * One-off rewrite of the old four-role model onto the current three roles:
 *
 *   volunteer    → student    (same member tier, same access)
 *   coordinator  → faculty    (same member tier, same access)
 *
 * The current model is `student` | `faculty` | `admin`, where `faculty` and
 * `student` carry identical access and only `admin` reaches the operations
 * console. Nothing here can create or promote an admin — `sync-admins` remains
 * the only thing that does that, via ADMIN_EMAILS.
 *
 * Run this once against the live database after deploying the new code. It is
 * idempotent: a second run finds nothing to do.
 *
 * Usage (from /server):
 *   npm run migrate-roles
 *   npm run migrate-roles -- --dry-run    # report only, change nothing
 *
 * Point it at the real database with MONGODB_URI (+ USE_MEMORY_DB=false) in
 * server/.env, e.g. the Atlas connection string the deployed API uses.
 */
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');

const dryRun = process.argv.includes('--dry-run');

async function main() {
  await connectDB();
  console.log(`[migrate-roles] database: ${mongoose.connection.name}`);
  console.log(`[migrate-roles] mode: ${dryRun ? 'DRY RUN (no writes)' : 'live'}`);
  console.log(`[migrate-roles] current roles: ${User.ROLES.join(', ')}`);
  console.log(`[migrate-roles] legacy map: ${JSON.stringify(User.LEGACY_ROLES)}\n`);

  // Anything outside the current vocabulary — a legacy role, or a value edited
  // straight into the collection by hand.
  const stale = await User.collection
    .find({ role: { $nin: User.ROLES } })
    .project({ email: 1, role: 1 })
    .toArray();

  if (!stale.length) {
    console.log('[migrate-roles] nothing to do — every account already has a current role.');
    await mongoose.connection.close();
    process.exit(0);
  }

  console.log(`[migrate-roles] ${stale.length} account(s) on a legacy role:\n`);

  for (const doc of stale) {
    const from = doc.role;
    const to = User.normalizeRole(from);
    console.log(`  ${doc.email}: ${from} → ${to}`);
  }

  if (dryRun) {
    console.log('\n[migrate-roles] dry run — nothing was written. Re-run without --dry-run to apply.');
    await mongoose.connection.close();
    process.exit(0);
  }

  // A raw collection write, not `save()`: the schema enum would reject the very
  // legacy values we are here to replace.
  const result = await User.collection.updateMany(
    { role: { $nin: User.ROLES } },
    [{ $set: { role: { $switch: {
      branches: Object.entries(User.LEGACY_ROLES).map(([from, to]) => ({ case: { $eq: ['$role', from] }, then: to })),
      default: 'student',
    } } } }]
  );

  const counts = await User.collection.aggregate([
    { $group: { _id: '$role', n: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  console.log(
    `\n[migrate-roles] done — updated ${result.modifiedCount} account(s). ` +
      `Roles now: ${counts.map((c) => `${c._id}=${c.n}`).join(', ')}`
  );
  console.log('[migrate-roles] note: former coordinators no longer have operations-console access. Promote anyone who still needs it with `npm run sync-admins`.');

  await mongoose.connection.close();
  process.exit(0);
}

main().catch(async (e) => {
  console.error('[migrate-roles] failed:', e.message);
  try {
    await mongoose.connection.close();
  } catch {
    // ignore
  }
  process.exit(1);
});