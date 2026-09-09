const User = require('../models/User');
const Referral = require('../models/Referral');
const PointRule = require('../models/PointRule');
const ApiError = require('../utils/ApiError');
const { awardImpact } = require('./impact.service');

/**
 * Cheap pre-check so callers can reject a bad referrer email BEFORE creating
 * the registration/contribution. createReferral() re-validates.
 */
function assertValidReferrer(referrerEmail, referredUser) {
  if (!referrerEmail) return;
  const email = String(referrerEmail).toLowerCase().trim();
  if (!email.endsWith('@mmmut.ac.in')) {
    throw ApiError.badRequest('Referrer must be an MMMUT email address');
  }
  if (email === String(referredUser.email).toLowerCase()) {
    throw ApiError.badRequest('You cannot refer yourself');
  }
}

/**
 * Records "Student A influenced Student B" when B registers for an event or
 * contributes to a campaign and names A's MMMUT email. The referral stays
 * PENDING until B's action is verified.
 */
async function createReferral({ referrerEmail, referredUser, sourceType, sourceId }) {
  if (!referrerEmail) return null;
  const email = String(referrerEmail).toLowerCase().trim();
  if (!email.endsWith('@mmmut.ac.in')) {
    throw ApiError.badRequest('Referrer must be an MMMUT email address');
  }
  if (email === String(referredUser.email).toLowerCase()) {
    throw ApiError.badRequest('You cannot refer yourself');
  }

  const dup = await Referral.findOne({ referred: referredUser._id, sourceType, sourceId });
  if (dup) return dup;

  const referrer = await User.findOne({ email });
  return Referral.create({
    referrerEmail: email,
    referrer: referrer ? referrer._id : null,
    referred: referredUser._id,
    sourceType,
    sourceId,
    status: 'pending',
  });
}

/**
 * Called when a source action (a registration or contribution) is verified.
 * Awards influence points to the referrer — only if the referrer resolves to
 * a real account and is not the same person.
 */
async function awardReferralsForSource({ sourceType, sourceId }) {
  const referrals = await Referral.find({ sourceType, sourceId, status: 'pending' })
    .populate('referrer')
    .populate('referred');

  let awarded = 0;
  for (const r of referrals) {
    if (!r.referrer || !r.referred) continue; // referrer email never matched an account
    if (String(r.referrer._id) === String(r.referred._id)) {
      r.status = 'rejected';
      await r.save();
      continue;
    }
    const rule = await PointRule.findOne({ actionType: 'influence', active: true });
    const { created, points } = await awardImpact({
      studentId: r.referrer._id,
      actionType: 'influence',
      sourceType: 'referral',
      sourceId: r._id,
      title: `Influenced ${r.referred.name} to take action`,
      metadata: { referredName: r.referred.name, referredEmail: r.referred.email },
      verifiedBy: 'system:referral',
    });
    r.status = created ? 'awarded' : 'rejected';
    r.pointsAwarded = created ? points : 0;
    r.awardedAt = created ? new Date() : null;
    await r.save();
    if (created) awarded += rule ? 1 : 0;
  }
  return awarded;
}

module.exports = { assertValidReferrer, createReferral, awardReferralsForSource };
