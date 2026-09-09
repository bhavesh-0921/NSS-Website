const router = require('express').Router();
const { z } = require('zod');
const mongoose = require('mongoose');
const Campaign = require('../models/Campaign');
const Contribution = require('../models/Contribution');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { logAudit } = require('../services/audit.service');
const { assertValidReferrer, createReferral } = require('../services/referral.service');
const { createOrder, activeProvider } = require('../services/payment.service');

const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', asyncHandler(async (_req, res) => {
  const items = await Campaign.find({ isCancelled: false }).sort({ startDate: 1 });
  res.json({ items });
}));

router.get('/:slug', asyncHandler(async (req, res) => {
  const campaign = await Campaign.findOne({ slug: req.params.slug });
  if (!campaign) throw ApiError.notFound('Campaign not found');

  const [agg] = await Contribution.aggregate([
    { $match: { campaign: campaign._id } },
    {
      $group: {
        _id: null,
        contributors: { $addToSet: '$student' },
        physicalCount: { $sum: { $cond: [{ $eq: ['$type', 'physical'] }, 1, 0] } },
        items: { $sum: { $cond: [{ $eq: ['$type', 'physical'] }, '$quantity', 0] } },
        monetaryCount: { $sum: { $cond: [{ $eq: ['$type', 'monetary'] }, 1, 0] } },
        volunteerCount: { $sum: { $cond: [{ $eq: ['$type', 'volunteer'] }, 1, 0] } },
        verified: { $sum: { $cond: [{ $eq: ['$verificationStatus', 'verified'] }, 1, 0] } },
        funds: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$amount', 0] } },
      },
    },
  ]);

  const publicStats = {
    contributors: agg?.contributors?.length || 0,
    physicalContributions: agg?.physicalCount || 0,
    itemsCollected: agg?.items || 0,
    monetaryContributions: agg?.monetaryCount || 0,
    volunteers: agg?.volunteerCount || 0,
    verified: agg?.verified || 0,
    fundsRaised: agg?.funds || 0,
  };

  let myContributions = null;
  if (req.user) {
    myContributions = await Contribution.find({ campaign: campaign._id, student: req.user._id }).sort({ createdAt: -1 });
  }

  res.json({ campaign, publicStats, myContributions });
}));

const contributionSchema = z.object({
  type: z.enum(['physical', 'monetary', 'volunteer'], { message: 'Choose a contribution type' }),
  itemType: z.string().max(120).optional().default(''),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(500).optional().default(1),
  deliveryMode: z.enum(['pickup', 'dropoff', 'none']).optional().default('none'),
  address: z.string().max(400).optional().default(''),
  preferredSlot: z.string().max(120).optional().default(''),
  dropOffLocation: z.string().max(200).optional().default(''),
  amount: z.coerce.number().min(0).optional(),
  volunteerRole: z.string().max(120).optional().default(''),
  availability: z.string().max(300).optional().default(''),
  referrerEmail: z.string().optional().default(''),
  notes: z.string().max(500).optional().default(''),
});

router.post('/:slug/contribution', requireAuth, validate(contributionSchema), asyncHandler(async (req, res) => {
  const data = req.body;
  const campaign = await Campaign.findOne({ slug: req.params.slug });
  if (!campaign) throw ApiError.notFound('Campaign not found');
  if (campaign.isCancelled) throw ApiError.badRequest('This campaign is not accepting contributions');
  if (campaign.computedStatus === 'upcoming') {
    throw ApiError.badRequest(`This campaign starts on ${new Date(campaign.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}`);
  }
  if (campaign.computedStatus === 'completed') {
    throw ApiError.badRequest('This campaign has ended');
  }

  const cfg = campaign.configuration || {};
  assertValidReferrer(data.referrerEmail, req.user);

  const contribution = { campaign: campaign._id, student: req.user._id, type: data.type, notes: data.notes, referrerEmail: String(data.referrerEmail || '').toLowerCase().trim() };

  if (data.type === 'physical') {
    if (!cfg.acceptsPhysical) throw ApiError.badRequest('This campaign does not accept physical items');
    if (cfg.itemTypes?.length && !cfg.itemTypes.includes(data.itemType)) {
      throw ApiError.badRequest('Choose a valid item type');
    }
    if (!data.itemType) throw ApiError.badRequest('Choose what you want to contribute');
    if (data.deliveryMode === 'pickup') {
      if (!data.address.trim()) throw ApiError.badRequest('Pickup address is required');
      contribution.address = data.address;
      contribution.preferredSlot = data.preferredSlot;
    } else if (data.deliveryMode === 'dropoff') {
      if (!data.dropOffLocation) throw ApiError.badRequest('Choose a drop-off location');
      if (cfg.dropOffLocations?.length && !cfg.dropOffLocations.some((l) => l.name === data.dropOffLocation)) {
        throw ApiError.badRequest('Choose a valid drop-off location');
      }
      contribution.dropOffLocation = data.dropOffLocation;
    } else {
      throw ApiError.badRequest('Choose pickup or drop-off');
    }
    contribution.itemType = data.itemType;
    contribution.quantity = data.quantity;
    contribution.deliveryMode = data.deliveryMode;
    contribution.collectionStatus = 'not_scheduled';
  } else if (data.type === 'monetary') {
    if (!cfg.acceptsMonetary) throw ApiError.badRequest('This campaign does not accept monetary donations');
    if (!data.amount || !Number.isFinite(data.amount)) throw ApiError.badRequest('Enter an amount');
    if (data.amount < (cfg.minAmount ?? 10)) throw ApiError.badRequest(`Minimum amount is ₹${cfg.minAmount ?? 10}`);
    if (data.amount > (cfg.maxAmount ?? 100000)) throw ApiError.badRequest(`Maximum amount is ₹${cfg.maxAmount ?? 100000}`);

    const order = await createOrder({
      amount: data.amount,
      receipt: `${campaign.slug}_${req.user._id}_${Date.now()}`.slice(0, 40),
      notes: { campaign: campaign.slug, student: String(req.user._id) },
    });
    contribution.amount = data.amount;
    contribution.paymentProvider = order.provider;
    contribution.paymentOrderId = order.orderId;
    contribution.paymentStatus = 'pending';
    contribution.deliveryMode = 'none';
    contribution.collectionStatus = 'not_required';
    contribution._order = order;
  } else {
    if (!cfg.acceptsVolunteer) throw ApiError.badRequest('This campaign is not accepting volunteers right now');
    if (!data.volunteerRole) throw ApiError.badRequest('Choose a volunteer role');
    if (cfg.volunteerRoles?.length && !cfg.volunteerRoles.includes(data.volunteerRole)) {
      throw ApiError.badRequest('Choose a valid volunteer role');
    }
    contribution.volunteerRole = data.volunteerRole;
    contribution.availability = data.availability;
    contribution.deliveryMode = 'none';
    contribution.collectionStatus = 'not_required';
  }

  const doc = await Contribution.create(contribution);

  if (data.referrerEmail) {
    await createReferral({
      referrerEmail: doc.referrerEmail,
      referredUser: req.user,
      sourceType: 'campaign',
      sourceId: doc._id,
    });
  }

  await logAudit({
    actor: req.user._id,
    action: 'contribution.create',
    entityType: 'contribution',
    entityId: doc._id,
    newState: { campaign: campaign.slug, type: data.type, student: req.user.email },
  });

  const payment = data.type === 'monetary'
    ? { provider: doc.paymentProvider, orderId: doc.paymentOrderId, amount: doc.amount, keyId: activeProvider() === 'razorpay' ? undefined : null }
    : null;

  res.status(201).json({ contribution: doc, payment });
}));

router.get('/:slug/my', requireAuth, asyncHandler(async (req, res) => {
  const campaign = await Campaign.findOne({ slug: req.params.slug });
  if (!campaign) throw ApiError.notFound('Campaign not found');
  const items = await Contribution.find({ campaign: campaign._id, student: req.user._id }).sort({ createdAt: -1 });
  res.json({ items });
}));

module.exports = router;
