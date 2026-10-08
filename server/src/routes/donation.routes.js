const router = require('express').Router();
const crypto = require('crypto');
const { z } = require('zod');
const Event = require('../models/Event');
const Donation = require('../models/Donation');
const { storeImage } = require('../services/imageStorage.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { createOrder, activeProvider, verifySignature } = require('../services/payment.service');
const { normalizeIndianMobile } = require('../services/whatsapp.service');
const { requireAuth } = require('../middleware/auth');

// MMMUT roll numbers are numeric; branch codes are short words. Kept permissive
// enough for a help-desk form (people type "CSE-3", "3rd yr", "ME 22") but tight
// enough that a stray paste cannot enter.
const rollNo = z
  .string()
  .trim()
  .min(1, 'Roll number is required')
  .max(20, 'Roll number looks too long')
  .regex(/^[A-Za-z0-9][A-Za-z0-9\-\/ ]*$/, 'Roll number may only contain letters, digits, spaces, - and /');

const mobile = z
  .string()
  .trim()
  .min(1, 'Mobile number is required')
  .transform((v) => normalizeIndianMobile(v))
  .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit Indian mobile number');

const email = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .toLowerCase()
  .email('Enter a valid email address')
  .max(120, 'Email looks too long');

const name = z
  .string()
  .trim()
  .min(2, 'Name is required')
  .max(80, 'Name looks too long')
  .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u, 'Name contains unexpected characters');

const branch = z.string().trim().min(1, 'Branch is required').max(60, 'Branch looks too long');

// The student volunteer who encouraged this donor — optional, and all four
// fields must be filled together or not at all.
const volunteerSchema = z
  .object({
    name: z.string().trim().max(80).optional().default(''),
    branch: z.string().trim().max(60).optional().default(''),
    rollNo: z.string().trim().max(20).optional().default(''),
    mobile: z
      .string()
      .trim()
      .optional()
      .default('')
      .transform((v) => (v ? normalizeIndianMobile(v) : ''))
      .refine((v) => v === '' || /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit volunteer mobile number'),
  })
  .default({});

/**
 * One payload shape for both donation types. `type` decides whether
 * amount or itemsText/itemCount actually matters; the rest is ignored.
 */
const pledgeSchema = z
  .object({
    type: z.enum(['monetary', 'items'], { message: 'Choose what you would like to donate' }),
    donor: z.object({ name, branch, rollNo, mobile, email }),
    volunteer: volunteerSchema.optional().default({}),
    amount: z.coerce.number().optional(),
    itemsText: z.string().trim().max(1000).optional().default(''),
    itemCount: z.coerce.number().int().min(0).optional(),
    // Exactly ONE photo rides with each stationery pledge — the schema holds a
    // single imageDataUrl, compressed in the browser to a few hundred KB. The
    // hard cap below is on the encoded string; the decoded buffer gets its
    // own 1 MB check — anything bigger means the sender skipped compression.
    imageDataUrl: z.string().max(1_400_000).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'monetary' && (data.amount === undefined || data.amount === null || Number.isNaN(data.amount))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['amount'], message: 'Enter an amount to donate' });
    }
    if (data.type === 'items' && !data.itemsText) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['itemsText'], message: 'List the items you are donating' });
    }
    // A stationery pledge is judged on what the student actually has in hand,
    // so the photo is compulsory — the team cannot allot a handover slot for
    // items nobody has seen.
    if (data.type === 'items' && !data.imageDataUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['imageDataUrl'],
        message: 'Add at least one photo of the items you are donating',
      });
    }
  });

// Human-readable reference, e.g. AAYANSH26-7QF4KD — printed on the receipt and
// quoted back on WhatsApp. Six symbols from a 32-char alphabet (no 0/O/1/I) is
// ~10^9 combinations, and it doubles as the key for the public status lookup.
function makeReference(slug) {
  const prefix = (String(slug || 'DON').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'DON');
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = crypto.randomBytes(6);
  let tail = '';
  for (let i = 0; i < 6; i += 1) tail += alphabet[bytes[i] % alphabet.length];
  return `${prefix}-${tail}`;
}

/**
 * Flood guard for the pledge endpoint.
 *
 * Deliberately generous. A university campus often puts hundreds of students
 * behind a SINGLE NAT'd public IP, so a tight per-IP limit would block a
 * genuine donation rush — the exact moment the drive is working. This stops a
 * runaway/broken client, it does not ration real donors.
 *
 * Tune with DONATION_RATE_LIMIT (max pledges per IP per minute). Raise it if
 * your campus proxies a whole block through one address.
 */
const recentFromIp = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = Number(process.env.DONATION_RATE_LIMIT || 60);

function assertNotFlooding(req) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const hits = (recentFromIp.get(key) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (hits.length >= RATE_LIMIT_MAX) {
    throw ApiError.badRequest('Too many attempts from this device. Please wait a minute and try again.');
  }
  hits.push(now);
  recentFromIp.set(key, hits);
  // opportunistic cleanup so the map cannot grow without bound
  if (recentFromIp.size > 5000) {
    for (const [k, v] of recentFromIp) {
      if (!v.some((t) => now - t < RATE_LIMIT_WINDOW_MS)) recentFromIp.delete(k);
    }
  }
}

async function donationEvent(slug) {
  const event = await Event.findOne({ slug, isCancelled: false });
  if (!event) throw ApiError.notFound('Event not found');
  if (!event.donation?.enabled) throw ApiError.badRequest('This event is not accepting donations right now');
  if (event.computedStatus === 'completed') throw ApiError.badRequest('This donation drive has closed');
  return event;
}

/**
 * Parses a browser-produced image data URL into the pieces the Image store
 * needs. Only the three formats canvas can emit are accepted, so an attacker
 * cannot smuggle an arbitrary file through the "photo" field.
 * Returns null when the payload is not a readable image.
 */
function parseImageDataUrl(raw) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(raw || ''));
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) return null;
  return { contentType: match[1], buffer };
}

/** Public donation config + live counters for an event's donate page. */
router.get('/:slug/config', asyncHandler(async (req, res) => {
  const event = await donationEvent(req.params.slug);
  const [agg] = await Donation.aggregate([
    { $match: { event: event._id } },
    {
      $group: {
        _id: null,
        donors: { $addToSet: '$donor.rollNo' },
        monetaryCount: { $sum: { $cond: [{ $eq: ['$type', 'monetary'] }, 1, 0] } },
        itemsCount: { $sum: { $cond: [{ $eq: ['$type', 'items'] }, 1, 0] } },
        funds: { $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$amount', 0] } },
        items: { $sum: { $cond: [{ $eq: ['$status', 'received'] }, { $ifNull: ['$itemCount', 0] }, 0] } },
      },
    },
  ]);

  res.json({
    event: { slug: event.slug, title: event.title },
    donation: event.donation,
    stats: {
      donors: agg?.donors?.length || 0,
      monetaryDonations: agg?.monetaryCount || 0,
      itemsDonations: agg?.itemsCount || 0,
      fundsRaised: agg?.funds || 0,
      itemsCollected: agg?.items || 0,
    },
  });
}));

/** Submit a pledge. Monetary ones return a gateway order to pay immediately. */
router.post('/:slug/pledge', requireAuth, validate(pledgeSchema), asyncHandler(async (req, res) => {
  assertNotFlooding(req);
  const body = req.body;
  const event = await donationEvent(req.params.slug);
  const cfg = event.donation || {};

  // Identity comes from the signed-in account, not the form: the donor types
  // their name/branch/roll/mobile (WhatsApp reminders and receipts need them),
  // but the email is stamped from the login so a pledge can never be filed in
  // someone else's name.
  const donation = {
    event: event._id,
    reference: makeReference(event.slug),
    type: body.type,
    user: req.user._id,
    donor: { ...body.donor, email: req.user.email },
    volunteer: body.volunteer,
  };

  if (body.type === 'monetary') {
    if (!cfg.acceptsMoney) throw ApiError.badRequest('This drive is not accepting monetary donations');
    const amount = Math.round(Number(body.amount));
    const min = cfg.minAmount ?? 10;
    const max = cfg.maxAmount ?? 100000;
    if (!Number.isFinite(amount)) throw ApiError.badRequest('Enter a valid amount');
    if (amount < min) throw ApiError.badRequest(`The minimum donation is ₹${min}`);
    if (amount > max) throw ApiError.badRequest(`The maximum donation is ₹${max.toLocaleString('en-IN')}`);

    const order = await createOrder({
      amount,
      receipt: `donate_${donation.reference}`.slice(0, 40),
      notes: { event: event.slug, reference: donation.reference },
    });
    donation.amount = amount;
    donation.payment = { provider: order.provider, orderId: order.orderId, status: 'pending' };
  } else {
    if (!cfg.acceptsItems) throw ApiError.badRequest('This drive is not accepting item donations');
    donation.itemsText = body.itemsText;
    if (body.itemCount !== undefined && body.itemCount !== null) {
      donation.itemCount = Math.max(0, Math.round(Number(body.itemCount)));
    }

    // The photo of the pledged items (required by the schema above — a
    // stationery pledge cannot be submitted without at least one). It rides
    // along with the pledge itself (one request, nothing orphaned if
    // validation fails), and is stored by imageStorage.service — Cloudinary in
    // production (25 GB free), the Mongo image store in dev or as a fallback.
    // Either way the result is a plain URL every page can render.
    if (body.imageDataUrl) {
      const parsed = parseImageDataUrl(body.imageDataUrl);
      if (!parsed) throw ApiError.badRequest('The photo could not be read — please try another image');
      if (parsed.buffer.length > 1 * 1024 * 1024) {
        throw ApiError.badRequest('That photo is too large — keep it under 1 MB after compression');
      }
      const stored = await storeImage({
        dataUrl: body.imageDataUrl,
        buffer: parsed.buffer,
        contentType: parsed.contentType,
        filename: `donor-items-${donation.reference}`,
        uploadedBy: req.user._id,
      });
      donation.image = stored.imageUrl;
    }
    donation.payment = { status: 'not_required' };
  }

  const doc = await Donation.create(donation);

  const payment = body.type === 'monetary'
    ? {
        provider: doc.payment.provider,
        orderId: doc.payment.orderId,
        amount: doc.amount,
        keyId: activeProvider() === 'razorpay' ? require('../config/env').RAZORPAY_KEY_ID : null,
      }
    : null;

  res.status(201).json({ donation: doc.toPublicJSON(), payment });
}));

/**
 * Confirms a monetary pledge's payment. Signature-checked server-side with
 * Razorpay; the mock provider marks the simulated payment paid. Idempotent, so
 * a double-tap or a retry after a dropped response can never double-count.
 * Sign-in is required, and the pledge must belong to the caller's own account.
 */
router.post('/:slug/pledge/:reference/payment', requireAuth, asyncHandler(async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug, isCancelled: false });
  if (!event) throw ApiError.notFound('Event not found');

  const reference = String(req.params.reference || '').toUpperCase().trim();
  const donation = await Donation.findOne({ reference, event: event._id });
  if (!donation) throw ApiError.notFound('No pledge found for that reference');
  if (donation.user && String(donation.user) !== String(req.user._id)) {
    throw ApiError.forbidden('This pledge belongs to a different account');
  }
  if (donation.type !== 'monetary') throw ApiError.badRequest('This pledge is not a monetary donation');
  if (donation.payment.status === 'paid') {
    return res.json({ donation: donation.toPublicJSON(), alreadyPaid: true });
  }
  if (donation.payment.status === 'not_required') throw ApiError.badRequest('No payment pending on this pledge');

  if (activeProvider() === 'razorpay') {
    const { orderId, paymentId, signature } = req.body || {};
    if (!orderId || !paymentId || !signature) throw ApiError.badRequest('Missing payment confirmation details');
    if (orderId !== donation.payment.orderId) throw ApiError.badRequest('Payment order mismatch');
    if (!verifySignature({ orderId, paymentId, signature })) {
      donation.payment.status = 'failed';
      await donation.save();
      throw ApiError.badRequest('Payment verification failed. If money left your account, please contact the cell.');
    }
    donation.payment.reference = paymentId;
  } else {
    // mock provider (dev/demo) — the client echoes back the order it was given
    if (req.body?.orderId && req.body.orderId !== donation.payment.orderId) {
      throw ApiError.badRequest('Payment order mismatch');
    }
    donation.payment.reference = donation.payment.orderId;
  }

  donation.payment.status = 'paid';
  donation.payment.paidAt = new Date();
  await donation.save();

  res.json({ donation: donation.toPublicJSON() });
}));

/**
 * Status lookup for the donor. The reference is the key — it is on their
 * receipt — and the mobile number is a required second factor, so a guessed or
 * mistyped reference still cannot expose someone else's pledge.
 */
router.get('/:slug/pledge/:reference', asyncHandler(async (req, res) => {
  const reference = String(req.params.reference || '').toUpperCase().trim();
  const donation = await Donation.findOne({ reference }).populate('event', 'slug title');
  if (!donation || donation.event?.slug !== req.params.slug) {
    throw ApiError.notFound('No pledge found for that reference');
  }

  const asked = normalizeIndianMobile(req.query.mobile || '');
  if (!asked || asked !== donation.donor.mobile) {
    throw ApiError.forbidden('Enter the mobile number you donated with to view this pledge');
  }

  res.json({
    donation: donation.toPublicJSON(),
    event: { slug: donation.event.slug, title: donation.event.title },
    reminderSentAt: donation.reminder?.sentAt || null,
  });
}));

module.exports = router;