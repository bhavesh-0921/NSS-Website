const router = require('express').Router();
const Contribution = require('../models/Contribution');
const Campaign = require('../models/Campaign');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { logAudit } = require('../services/audit.service');
const { awardImpact } = require('../services/impact.service');
const { awardReferralsForSource } = require('../services/referral.service');
const { activeProvider, verifySignature } = require('../services/payment.service');

// Confirms a monetary contribution's payment. With Razorpay this verifies the
// checkout signature server-side; with the mock provider (dev/demo) it marks
// the simulated payment as paid. On success the contribution is automatically
// verified and impact points + referrals are awarded.
router.post('/:id/payment', requireAuth, asyncHandler(async (req, res) => {
  const contribution = await Contribution.findById(req.params.id);
  if (!contribution) throw ApiError.notFound('Contribution not found');

  const isOwner = String(contribution.student) === String(req.user._id);
  const isStaff = req.user.role === 'admin' || req.user.role === 'coordinator';
  if (!isOwner && !isStaff) throw ApiError.forbidden('You can only confirm your own contributions');

  if (contribution.type !== 'monetary') throw ApiError.badRequest('This is not a monetary contribution');
  if (contribution.paymentStatus === 'paid') {
    return res.json({ contribution, alreadyPaid: true });
  }
  if (contribution.paymentStatus === 'not_required') throw ApiError.badRequest('No payment pending for this contribution');

  const campaign = await Campaign.findById(contribution.campaign);

  if (activeProvider() === 'razorpay') {
    const { orderId, paymentId, signature } = req.body || {};
    if (!orderId || !paymentId || !signature) throw ApiError.badRequest('Missing payment confirmation fields');
    if (orderId !== contribution.paymentOrderId) throw ApiError.badRequest('Payment order mismatch');
    if (!verifySignature({ orderId, paymentId, signature })) {
      contribution.paymentStatus = 'failed';
      await contribution.save();
      throw ApiError.badRequest('Payment signature verification failed');
    }
    contribution.paymentReference = paymentId;
  } else {
    // mock provider — dev/demo only
    if (req.body?.orderId && req.body.orderId !== contribution.paymentOrderId) {
      throw ApiError.badRequest('Payment order mismatch');
    }
    contribution.paymentReference = contribution.paymentOrderId;
  }

  contribution.paymentStatus = 'paid';
  contribution.verificationStatus = 'verified';
  contribution.verifiedAt = new Date();
  contribution.verifiedBy = null; // auto-verified by payment
  await contribution.save();

  await awardImpact({
    studentId: contribution.student,
    actionType: 'campaign_contribution',
    sourceType: 'contribution',
    sourceId: contribution._id,
    title: `Contributed ₹${contribution.amount} to ${campaign?.name || 'campaign'}`,
    verifiedBy: 'system:payment',
    metadata: { amount: contribution.amount, campaign: campaign?.slug },
  });

  await awardReferralsForSource({ sourceType: 'campaign', sourceId: contribution._id });

  await logAudit({
    actor: req.user._id,
    action: 'contribution.payment-confirmed',
    entityType: 'contribution',
    entityId: contribution._id,
    newState: { paymentStatus: 'paid', verificationStatus: 'verified' },
  });

  res.json({ contribution });
}));

module.exports = router;
