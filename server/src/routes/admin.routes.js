const router = require('express').Router();
const { z } = require('zod');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Campaign = require('../models/Campaign');
const Contribution = require('../models/Contribution');
const Donation = require('../models/Donation');
const ImpactRecord = require('../models/ImpactRecord');
const Recognition = require('../models/Recognition');
const AuditLog = require('../models/AuditLog');
const Setting = require('../models/Setting');
const Media = require('../models/Media');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logAudit } = require('../services/audit.service');
const { awardImpact, invalidateRuleCache } = require('../services/impact.service');
const { awardReferralsForSource } = require('../services/referral.service');
const { getPlatformStats, setStatOverrides, STAT_KEYS } = require('../services/stats.service');
const { toCSV } = require('../utils/csv');
const { buildReminder } = require('../services/whatsapp.service');
const mongoose = require('mongoose');

// Every admin route below requires the `admin` role. `faculty` and `student` are
// the same member tier and deliberately do NOT get operations-console access.
// The role is read from the DB in requireAuth — never from the client.
router.use(requireAuth, requireRole('admin'));

const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slugify = (s = '') =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const optionalDate = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : new Date(v)),
  z.date().nullable()
);
const optionalNumber = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().min(0).nullable()
);

async function uniqueSlug(base, model) {
  let slug = slugify(base) || 'item';
  let n = 2;
  while (await model.findOne({ slug })) {
    slug = `${slugify(base)}-${n++}`;
  }
  return slug;
}

/* ---------------------------------- overview --------------------------------- */

router.get('/overview', asyncHandler(async (_req, res) => {
  const now = new Date();
  const endedEvents = await Event.find({ endDate: { $lt: now } }).select('_id');
  const endedIds = endedEvents.map((e) => e._id);
  const [
    users, students, events, upcomingEvents, registrations, pendingAttendance,
    contributions, pendingVerification, verifiedContributions, activeCampaigns,
  ] = await Promise.all([
    User.countDocuments(),
    // `faculty` and `student` are one member tier, so both count as members here.
    User.countDocuments({ role: { $in: ['student', 'faculty'] } }),
    Event.countDocuments({ isCancelled: false }),
    Event.countDocuments({ isCancelled: false, endDate: { $gte: now } }),
    Registration.countDocuments({ status: 'registered' }),
    endedIds.length
      ? Registration.countDocuments({ status: 'registered', attendanceStatus: 'pending', event: { $in: endedIds } })
      : 0,
    Contribution.countDocuments(),
    Contribution.countDocuments({ verificationStatus: 'pending' }),
    Contribution.countDocuments({ verificationStatus: 'verified' }),
    Campaign.countDocuments({ isCancelled: false, startDate: { $lte: now }, endDate: { $gte: now } }),
  ]);

  const recentAudit = await AuditLog.find().sort({ createdAt: -1 }).limit(8).populate('actor', 'name role');
  const upcomingList = await Event.find({ isCancelled: false, endDate: { $gte: now } }).sort({ startDate: 1 }).limit(5);

  res.json({
    counts: {
      users, students, events, upcomingEvents, registrations, pendingAttendance,
      contributions, pendingVerification, verifiedContributions, activeCampaigns,
    },
    recentAudit,
    upcomingEvents: upcomingList,
  });
}));

/* ----------------------------------- events ---------------------------------- */

const eventBodySchema = z.object({
  title: z.string().trim().min(3, 'Title is too short'),
  description: z.string().trim().min(3, 'Description is too short'),
  longDescription: z.string().optional().default(''),
  whyItMatters: z.string().optional().default(''),
  whatStudentsDo: z.string().optional().default(''),
  whoCanParticipate: z.string().optional().default('All MMMUT students'),
  category: z.string().trim().min(2, 'Category is required'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  location: z.string().trim().optional().default('MMMUT Campus, Gorakhpur'),
  capacity: z.coerce.number().int().min(0).optional().default(0),
  image: z.string().optional().default(''),
  registrationOpen: z.coerce.boolean().optional().default(true),
  registrationDeadline: optionalDate.optional().default(null),
  isCancelled: z.coerce.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([]),
  donation: z.object({
    enabled: z.coerce.boolean().optional().default(false),
    headline: z.string().trim().max(200).optional().default(''),
    intro: z.string().trim().max(2000).optional().default(''),
    acceptsMoney: z.coerce.boolean().optional().default(true),
    minAmount: z.coerce.number().min(1).optional().default(10),
    maxAmount: z.coerce.number().min(1).optional().default(100000),
    suggestedAmounts: z.array(z.coerce.number().min(1)).optional().default([]),
    acceptsItems: z.coerce.boolean().optional().default(true),
    itemsLabel: z.string().trim().max(80).optional().default('Stationery items'),
    itemsPlaceholder: z.string().trim().max(300).optional().default(''),
    collectionPlaces: z.array(z.string().trim().max(200)).optional().default([]),
    collectionWindows: z.array(z.string().trim().max(120)).optional().default([]),
    volunteerPrompt: z.string().trim().max(200).optional().default(''),
    receiptNote: z.string().trim().max(500).optional().default(''),
  }).optional(),
});

router.get('/events', asyncHandler(async (_req, res) => {
  const docs = await Event.find().sort({ startDate: -1 });
  const counts = await Registration.aggregate([
    { $match: { status: 'registered' } },
    { $group: { _id: '$event', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ items: docs.map((e) => ({ ...e.toJSON(), registeredCount: countMap[String(e._id)] || 0 })) });
}));

router.post('/events', validate(eventBodySchema), asyncHandler(async (req, res) => {
  if (req.body.endDate < req.body.startDate) throw ApiError.badRequest('End date must be after the start date');
  const event = await Event.create({ ...req.body, slug: await uniqueSlug(req.body.title, Event) });
  await logAudit({ actor: req.user._id, action: 'event.create', entityType: 'event', entityId: event._id, newState: { title: event.title } });
  res.status(201).json({ event });
}));

router.patch('/events/:id', validate(eventBodySchema.partial()), asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw ApiError.notFound('Event not found');
  const previousState = { title: event.title, registrationOpen: event.registrationOpen, isCancelled: event.isCancelled };
  Object.assign(event, req.body);
  await event.save();
  await logAudit({ actor: req.user._id, action: 'event.update', entityType: 'event', entityId: event._id, previousState, newState: { title: event.title, registrationOpen: event.registrationOpen, isCancelled: event.isCancelled } });
  res.json({ event });
}));

router.delete('/events/:id', asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw ApiError.notFound('Event not found');
  const regs = await Registration.countDocuments({ event: event._id });
  if (regs > 0) {
    event.isCancelled = true;
    await event.save();
    await logAudit({ actor: req.user._id, action: 'event.cancel', entityType: 'event', entityId: event._id, newState: { isCancelled: true } });
    return res.json({ softCancelled: true, event });
  }
  await event.deleteOne();
  await logAudit({ actor: req.user._id, action: 'event.delete', entityType: 'event', entityId: event._id, previousState: { title: event.title } });
  res.json({ deleted: true });
}));

/* -------------------------------- registrations ------------------------------- */

router.get('/events/:id/registrations', asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw ApiError.notFound('Event not found');
  const items = await Registration.find({ event: event._id })
    .populate('student', 'name email studentId branch year profilePhoto')
    .sort({ createdAt: 1 });
  res.json({ event, items });
}));

// Verify a single registration → awards impact points + influence referrals
router.patch('/registrations/:id', validate(z.object({
  attendanceStatus: z.enum(['present', 'absent', 'pending']).optional(),
  verify: z.boolean().optional(),
})), asyncHandler(async (req, res) => {
  const reg = await Registration.findById(req.params.id).populate('event');
  if (!reg) throw ApiError.notFound('Registration not found');
  const previousState = { attendanceStatus: reg.attendanceStatus, verifiedAt: reg.verifiedAt };

  if (req.body.attendanceStatus) reg.attendanceStatus = req.body.attendanceStatus;

  const awarded = [];
  if (req.body.verify) {
    if (reg.status !== 'registered') throw ApiError.badRequest('This registration was cancelled');
    if (!reg.verifiedAt) {
      reg.attendanceStatus = 'present';
      reg.verifiedAt = new Date();
      reg.verifiedBy = req.user._id;

      const part = await awardImpact({
        studentId: reg.student,
        actionType: 'event_participation',
        sourceType: 'registration',
        sourceId: reg._id,
        title: `Participated: ${reg.event.title}`,
        verifiedBy: `admin:${req.user._id}`,
        metadata: { eventTitle: reg.event.title, category: reg.event.category },
      });
      if (part.created) awarded.push({ actionType: 'event_participation', points: part.points });

      if (reg.event.category === 'Blood Donation') {
        const bd = await awardImpact({
          studentId: reg.student,
          actionType: 'blood_donation',
          sourceType: 'registration',
          sourceId: reg._id,
          title: `Blood donation: ${reg.event.title}`,
          verifiedBy: `admin:${req.user._id}`,
          metadata: { eventTitle: reg.event.title },
        });
        if (bd.created) awarded.push({ actionType: 'blood_donation', points: bd.points });
      }

      await awardReferralsForSource({ sourceType: 'event', sourceId: reg._id });
    }
  }

  await reg.save();
  await logAudit({
    actor: req.user._id,
    action: req.body.verify ? 'registration.verify' : 'registration.update',
    entityType: 'registration',
    entityId: reg._id,
    previousState,
    newState: { attendanceStatus: reg.attendanceStatus, verifiedAt: reg.verifiedAt, awarded },
  });
  res.json({ registration: reg, awarded });
}));

// Bulk verify attendance by MMMUT email list
router.post('/events/:id/verify-attendance', validate(z.object({
  presentEmails: z.array(z.string().email()).min(1, 'Provide at least one email'),
})), asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw ApiError.notFound('Event not found');

  const result = { verified: 0, alreadyVerified: 0, notRegistered: [] };
  for (const email of req.body.presentEmails) {
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) { result.notRegistered.push(email); continue; }
    const reg = await Registration.findOne({ event: event._id, student: user._id, status: 'registered' });
    if (!reg) { result.notRegistered.push(email); continue; }
    if (reg.verifiedAt) { result.alreadyVerified += 1; continue; }

    reg.attendanceStatus = 'present';
    reg.verifiedAt = new Date();
    reg.verifiedBy = req.user._id;
    await reg.save();

    await awardImpact({
      studentId: user._id,
      actionType: 'event_participation',
      sourceType: 'registration',
      sourceId: reg._id,
      title: `Participated: ${event.title}`,
      verifiedBy: `admin:${req.user._id}`,
      metadata: { eventTitle: event.title, category: event.category },
    });
    if (event.category === 'Blood Donation') {
      await awardImpact({
        studentId: user._id,
        actionType: 'blood_donation',
        sourceType: 'registration',
        sourceId: reg._id,
        title: `Blood donation: ${event.title}`,
        verifiedBy: `admin:${req.user._id}`,
        metadata: { eventTitle: event.title },
      });
    }
    await awardReferralsForSource({ sourceType: 'event', sourceId: reg._id });
    result.verified += 1;
  }

  await logAudit({ actor: req.user._id, action: 'registration.bulk-verify', entityType: 'event', entityId: event._id, newState: result });
  res.json(result);
}));

/* --------------------------------- campaigns ---------------------------------- */

router.get('/campaigns', asyncHandler(async (_req, res) => {
  const items = await Campaign.find().sort({ startDate: -1 });
  res.json({ items });
}));

router.get('/campaigns/:slug/overview', asyncHandler(async (req, res) => {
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
        pendingVerification: { $sum: { $cond: [{ $eq: ['$verificationStatus', 'pending'] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ['$verificationStatus', 'rejected'] }, 1, 0] } },
        funds: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$amount', 0] } },
        pendingPayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'pending'] }, 1, 0] } },
      },
    },
  ]);

  const [collectionQueue, scheduled, received, volunteerQueue] = await Promise.all([
    Contribution.find({ campaign: campaign._id, type: 'physical', deliveryMode: 'pickup', collectionStatus: 'not_scheduled', verificationStatus: 'pending' })
      .populate('student', 'name email studentId branch year profilePhoto').sort({ createdAt: 1 }),
    Contribution.find({ campaign: campaign._id, collectionStatus: 'scheduled' })
      .populate('student', 'name email studentId branch').sort({ createdAt: 1 }),
    Contribution.find({ campaign: campaign._id, collectionStatus: 'received', verificationStatus: 'pending' })
      .populate('student', 'name email studentId branch').sort({ createdAt: 1 }),
    Contribution.find({ campaign: campaign._id, type: 'volunteer', verificationStatus: 'pending' })
      .populate('student', 'name email studentId branch year profilePhoto').sort({ createdAt: 1 }),
  ]);

  res.json({
    campaign,
    stats: {
      contributors: agg?.contributors?.length || 0,
      physicalContributions: agg?.physicalCount || 0,
      itemsCollected: agg?.items || 0,
      monetaryContributions: agg?.monetaryCount || 0,
      volunteerCount: agg?.volunteerCount || 0,
      verified: agg?.verified || 0,
      pendingVerification: agg?.pendingVerification || 0,
      rejected: agg?.rejected || 0,
      fundsRaised: agg?.funds || 0,
      pendingPayments: agg?.pendingPayments || 0,
    },
    collectionQueue,
    scheduled,
    received,
    volunteerQueue,
  });
}));

const campaignSchema = z.object({
  name: z.string().trim().min(3),
  slug: z.string().trim().toLowerCase().optional().default(''),
  tagline: z.string().optional().default(''),
  description: z.string().optional().default(''),
  cause: z.string().optional().default(''),
  image: z.string().optional().default(''),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  type: z.enum(['donation', 'event-series', 'other']).optional().default('donation'),
  configuration: z.record(z.any()).optional().default({}),
});

router.post('/campaigns', validate(campaignSchema), asyncHandler(async (req, res) => {
  if (req.body.endDate < req.body.startDate) throw ApiError.badRequest('End date must be after the start date');
  const campaign = await Campaign.create({
    ...req.body,
    slug: await uniqueSlug(req.body.slug || req.body.name, Campaign),
    configuration: { ...req.body.configuration },
  });
  await logAudit({ actor: req.user._id, action: 'campaign.create', entityType: 'campaign', entityId: campaign._id, newState: { name: campaign.name } });
  res.status(201).json({ campaign });
}));

router.patch('/campaigns/:id', validate(campaignSchema.partial()), asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) throw ApiError.notFound('Campaign not found');
  const previousState = { name: campaign.name, tagline: campaign.tagline };
  if (req.body.endDate && req.body.startDate && new Date(req.body.endDate) < new Date(req.body.startDate)) {
    throw ApiError.badRequest('End date must be after the start date');
  }
  Object.assign(campaign, req.body);
  await campaign.save();
  await logAudit({ actor: req.user._id, action: 'campaign.update', entityType: 'campaign', entityId: campaign._id, previousState, newState: { name: campaign.name } });
  res.json({ campaign });
}));

/* ---------------------------------- donations --------------------------------- */
// The AAYANSH'26 pipeline the NSS team works by hand:
//   allot (date + time + place, hands back a WhatsApp link) → received → or reject

router.get('/donations', asyncHandler(async (req, res) => {
  const { event: eventSlug, type, status, q } = req.query;
  const filter = {};
  if (eventSlug && eventSlug !== 'all') {
    const event = await Event.findOne({ slug: eventSlug });
    if (!event) throw ApiError.notFound('Event not found');
    filter.event = event._id;
  }
  if (type && type !== 'all') filter.type = type;
  if (status && status !== 'all') filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), 'i');
    filter.$or = [
      { reference: rx },
      { 'donor.name': rx },
      { 'donor.rollNo': rx },
      { 'donor.mobile': rx },
      { 'donor.email': rx },
      { 'volunteer.name': rx },
      { 'volunteer.rollNo': rx },
    ];
  }

  const items = await Donation.find(filter).populate('event', 'slug title').sort({ createdAt: -1 }).limit(300);

  const [agg] = await Donation.aggregate([
    ...(filter.event ? [{ $match: { event: filter.event } }] : []),
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        funds: { $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$amount', 0] } },
        submitted: { $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] } },
        allotted: { $sum: { $cond: [{ $eq: ['$status', 'allotted'] }, 1, 0] } },
        received: { $sum: { $cond: [{ $eq: ['$status', 'received'] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
        itemsReceived: { $sum: { $cond: [{ $eq: ['$status', 'received'] }, { $ifNull: ['$itemCount', 0] }, 0] } },
      },
    },
  ]);

  res.json({
    items,
    total: items.length,
    stats: {
      total: agg?.total || 0,
      fundsRaised: agg?.funds || 0,
      submitted: agg?.submitted || 0,
      allotted: agg?.allotted || 0,
      received: agg?.received || 0,
      rejected: agg?.rejected || 0,
      itemsReceived: agg?.itemsReceived || 0,
    },
  });
}));

const donationActionSchema = z.object({
  action: z.enum(['allot', 'mark-reminder-sent', 'receive', 'reject', 'note']),
  date: optionalDate,
  time: z.string().trim().max(60).optional().default(''),
  place: z.string().trim().max(200).optional().default(''),
  instructions: z.string().trim().max(500).optional().default(''),
  reason: z.string().trim().max(300).optional().default(''),
  adminNotes: z.string().trim().max(1000).optional(),
});

router.patch('/donations/:id', validate(donationActionSchema), asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id).populate('event', 'slug title');
  if (!donation) throw ApiError.notFound('Donation not found');

  const { action, date, time, place, instructions, reason, adminNotes } = req.body;
  const previousState = { status: donation.status, allotted: donation.allotment?.date || null };

  if (action === 'allot') {
    if (donation.status === 'received') throw ApiError.badRequest('This donation is already marked received');
    if (donation.status === 'rejected') throw ApiError.badRequest('This donation was rejected — undo that first');
    if (!date) throw ApiError.badRequest('Pick a collection date');
    if (!time) throw ApiError.badRequest('Pick a collection time');
    if (!place) throw ApiError.badRequest('Pick a collection place');

    donation.allotment = { date, time, place, instructions, allottedBy: req.user._id, allottedAt: new Date() };
    donation.status = 'allotted';
    // Re-allocating invalidates the old reminder — the donor must be told again.
    donation.reminder = { sentAt: null, channel: '', note: 'Re-allotted — reminder needs resending' };
  } else if (action === 'mark-reminder-sent') {
    if (!donation.allotment?.date) throw ApiError.badRequest('Allot a date and place before sending the reminder');
    donation.reminder = { sentAt: new Date(), channel: 'whatsapp', note: '' };
  } else if (action === 'receive') {
    if (donation.status === 'received') throw ApiError.badRequest('Already marked received');
    if (donation.status === 'rejected') throw ApiError.badRequest('This donation was rejected');
    if (donation.type === 'items' && !donation.allotment?.date) {
      throw ApiError.badRequest('Allot a collection slot before marking the items received');
    }
    donation.status = 'received';
    donation.receivedBy = req.user._id;
    donation.receivedAt = new Date();
  } else if (action === 'reject') {
    if (donation.status === 'received') throw ApiError.badRequest('This donation is already received — undo that first');
    if (!reason) throw ApiError.badRequest('Give a reason so the donor can be told');
    donation.status = 'rejected';
    donation.rejectReason = reason;
  } else if (action === 'note') {
    if (adminNotes === undefined) throw ApiError.badRequest('No note supplied');
    donation.adminNotes = adminNotes;
  }

  await donation.save();

  // Hand the admin a ready-to-send WhatsApp link whenever a slot exists, so the
  // reminder is one tap away instead of retyped by hand.
  let reminder = null;
  if (donation.allotment?.date && donation.status !== 'rejected') {
    reminder = buildReminder(donation, donation.event?.title);
  }

  await logAudit({
    actor: req.user._id,
    entityType: 'donation',
    entityId: donation._id,
    action: `donation.${action}`,
    previousState,
    newState: { status: donation.status, reference: donation.reference, allotted: donation.allotment?.date || null },
  });

  res.json({ donation, reminder });
}));

/* ------------------------------- report archive ------------------------------ */

const reportBodySchema = z.object({
  title: z.string().trim().min(3, 'Give the report a title'),
  year: z.string().trim().min(4, 'Year is required (e.g. 2025-26)'),
  type: z.enum(['annual', 'event', 'campaign']).optional().default('annual'),
  summary: z.string().trim().optional().default(''),
  coverImage: z.string().trim().optional().default(''),
  pdfUrl: z.string().trim().optional().default(''),
  stats: z.record(z.any()).optional().default({}),
});

router.get('/reports', asyncHandler(async (_req, res) => {
  const items = await Report.find().sort({ publishedAt: -1 }).lean();
  res.json({ items });
}));

router.post('/reports', validate(reportBodySchema), asyncHandler(async (req, res) => {
  const report = await Report.create({ ...req.body });
  await logAudit({ actor: req.user._id, action: 'report.create', entityType: 'report', entityId: report._id, newState: { title: report.title, year: report.year } });
  res.status(201).json({ report });
}));

router.patch('/reports/:id', validate(reportBodySchema.partial()), asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw ApiError.notFound('Report not found');
  const previousState = { title: report.title, year: report.year };
  Object.assign(report, req.body);
  await report.save();
  await logAudit({ actor: req.user._id, action: 'report.update', entityType: 'report', entityId: report._id, previousState, newState: { title: report.title } });
  res.json({ report });
}));

router.delete('/reports/:id', asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw ApiError.notFound('Report not found');
  await report.deleteOne();
  await logAudit({ actor: req.user._id, action: 'report.delete', entityType: 'report', entityId: req.params.id, previousState: { title: report.title } });
  res.json({ deleted: true });
}));

/* -------------------------------- contributions ------------------------------- */

router.get('/contributions', asyncHandler(async (req, res) => {
  const { campaign: campaignSlug, type, verification, collection, q } = req.query;
  const filter = {};
  if (campaignSlug && campaignSlug !== 'all') {
    const campaign = await Campaign.findOne({ slug: campaignSlug });
    if (!campaign) throw ApiError.notFound('Campaign not found');
    filter.campaign = campaign._id;
  }
  if (type && type !== 'all') filter.type = type;
  if (verification && verification !== 'all') filter.verificationStatus = verification;
  if (collection && collection !== 'all') filter.collectionStatus = collection;
  if (q) {
    const users = await User.find({
      $or: [
        { name: new RegExp(escapeRegex(String(q)), 'i') },
        { email: new RegExp(escapeRegex(String(q)), 'i') },
        { studentId: new RegExp(escapeRegex(String(q)), 'i') },
      ],
    }).select('_id');
    filter.student = { $in: users.map((u) => u._id) };
  }

  const items = await Contribution.find(filter)
    .populate('student', 'name email studentId branch year profilePhoto')
    .populate('campaign', 'name slug')
    .sort({ createdAt: -1 })
    .limit(200);

  res.json({ items, total: items.length });
}));

// State machine for the contribution pipeline. Every transition is audited.
router.patch('/contributions/:id', validate(z.object({
  action: z.enum(['schedule', 'receive', 'verify', 'reject']),
  slot: z.string().max(120).optional().default(''),
  collector: z.string().max(120).optional().default(''),
  note: z.string().max(400).optional().default(''),
})), asyncHandler(async (req, res) => {
  const contribution = await Contribution.findById(req.params.id).populate('campaign');
  if (!contribution) throw ApiError.notFound('Contribution not found');
  const previousState = {
    collectionStatus: contribution.collectionStatus,
    verificationStatus: contribution.verificationStatus,
  };
  const { action, slot, collector, note } = req.body;
  let awarded = [];

  if (action === 'schedule') {
    if (contribution.type !== 'physical' || contribution.deliveryMode !== 'pickup') {
      throw ApiError.badRequest('Only physical pickup contributions can be scheduled');
    }
    if (contribution.collectionStatus !== 'not_scheduled') {
      throw ApiError.badRequest('This pickup is already scheduled or received');
    }
    contribution.collectionStatus = 'scheduled';
    contribution.scheduledSlot = slot;
    contribution.collectedBy = collector;
  } else if (action === 'receive') {
    if (contribution.type !== 'physical') throw ApiError.badRequest('Only physical contributions can be marked received');
    if (!['not_scheduled', 'scheduled'].includes(contribution.collectionStatus)) {
      throw ApiError.badRequest('Items are already marked received');
    }
    contribution.collectionStatus = 'received';
  } else if (action === 'verify') {
    if (contribution.verificationStatus !== 'pending') throw ApiError.badRequest('This contribution was already processed');
    if (contribution.type === 'monetary' && contribution.paymentStatus !== 'paid') {
      throw ApiError.badRequest('Payment is not completed yet');
    }
    if (contribution.type === 'physical' && contribution.collectionStatus !== 'received') {
      throw ApiError.badRequest('Mark the items as received before verifying');
    }
    contribution.verificationStatus = 'verified';
    contribution.verifiedBy = req.user._id;
    contribution.verifiedAt = new Date();

    const actionType = contribution.type === 'volunteer' ? 'campaign_volunteer' : 'campaign_contribution';
    const impact = await awardImpact({
      studentId: contribution.student,
      actionType,
      sourceType: 'contribution',
      sourceId: contribution._id,
      title: `Contributed to ${contribution.campaign.name}`,
      verifiedBy: `admin:${req.user._id}`,
      metadata: {
        campaign: contribution.campaign.slug,
        type: contribution.type,
        itemType: contribution.itemType,
        quantity: contribution.quantity,
        amount: contribution.amount,
        volunteerRole: contribution.volunteerRole,
      },
    });
    if (impact.created) awarded = [{ actionType, points: impact.points }];

    await awardReferralsForSource({ sourceType: 'campaign', sourceId: contribution._id });
  } else if (action === 'reject') {
    if (contribution.verificationStatus !== 'pending') throw ApiError.badRequest('This contribution was already processed');
    contribution.verificationStatus = 'rejected';
    contribution.rejectNote = note;
  }

  await contribution.save();
  await logAudit({
    actor: req.user._id,
    action: `contribution.${action}`,
    entityType: 'contribution',
    entityId: contribution._id,
    previousState,
    newState: {
      collectionStatus: contribution.collectionStatus,
      verificationStatus: contribution.verificationStatus,
      awarded,
    },
  });
  res.json({ contribution, awarded });
}));

/* ---------------------------------- students ---------------------------------- */

router.get('/students', asyncHandler(async (req, res) => {
  const { q } = req.query;
  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { studentId: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  const points = await ImpactRecord.aggregate([
    { $group: { _id: '$student', points: { $sum: '$points' }, activities: { $sum: 1 } } },
  ]);
  const pointMap = new Map(points.map((p) => [String(p._id), p]));
  res.json({
    items: users.map((u) => ({
      ...u.toSafeJSON(),
      totalPoints: pointMap.get(String(u._id))?.points || 0,
      verifiedActivities: pointMap.get(String(u._id))?.activities || 0,
    })),
  });
}));

// Role changes are admin-only and always audited
router.patch('/students/:id/role', requireRole('admin'), validate(z.object({
  role: z.enum(User.ROLES),
})), asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound('Student not found');
  if (String(target._id) === String(req.user._id) && req.body.role !== 'admin') {
    throw ApiError.badRequest('You cannot demote your own account');
  }
  const previousState = { role: target.role };
  target.role = req.body.role;
  await target.save();
  await logAudit({ actor: req.user._id, action: 'student.role-change', entityType: 'user', entityId: target._id, previousState, newState: { role: target.role } });
  res.json({ user: target.toSafeJSON() });
}));

/* -------------------------------- recognition --------------------------------- */

router.get('/impact-records', asyncHandler(async (req, res) => {
  const { q, actionType } = req.query;
  const filter = {};
  if (actionType && actionType !== 'all') filter.actionType = actionType;
  if (q) {
    const users = await User.find({
      $or: [
        { name: new RegExp(escapeRegex(String(q)), 'i') },
        { email: new RegExp(escapeRegex(String(q)), 'i') },
      ],
    }).select('_id');
    filter.student = { $in: users.map((u) => u._id) };
  }
  const items = await ImpactRecord.find(filter)
    .populate('student', 'name email studentId branch year')
    .sort({ verifiedAt: -1 })
    .limit(200);
  res.json({ items });
}));

router.get('/recognitions', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.studentId) filter.student = req.query.studentId;
  const items = await Recognition.find(filter)
    .populate('student', 'name email studentId branch year')
    .sort({ issuedAt: -1 })
    .limit(200);
  res.json({ items });
}));

router.post('/recognitions', validate(z.object({
  email: z.string().trim().toLowerCase().email('Enter the student\'s MMMUT email'),
  type: z.enum(['certificate', 'title', 'milestone', 'shoutout']).optional().default('certificate'),
  title: z.string().trim().min(3, 'Title is required'),
  description: z.string().optional().default(''),
})), asyncHandler(async (req, res) => {
  const student = await User.findOne({ email: req.body.email });
  if (!student) throw ApiError.notFound('No account found for that email');
  const recognition = await Recognition.create({
    student: student._id,
    type: req.body.type,
    title: req.body.title,
    description: req.body.description,
    issuedBy: req.user.name,
  });
  await logAudit({ actor: req.user._id, action: 'recognition.award', entityType: 'recognition', entityId: recognition._id, newState: { student: student.email, title: recognition.title } });
  res.status(201).json({ recognition });
}));

/* ------------------------------- audit & stats -------------------------------- */

router.get('/audit-logs', asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const items = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).populate('actor', 'name email role');
  res.json({ items });
}));

router.get('/stats', asyncHandler(async (_req, res) => {
  res.json({ stats: await getPlatformStats() });
}));

router.patch('/stats', requireRole('admin'), validate(z.object(Object.fromEntries(STAT_KEYS.map((k) => [k, optionalNumber])))), asyncHandler(async (req, res) => {
  const stats = await setStatOverrides(req.body);
  await logAudit({ actor: req.user._id, action: 'stats.update-overrides', entityType: 'setting', entityId: 'stats', newState: req.body });
  res.json({ stats });
}));

/* ------------------------------ photo gallery -------------------------------- */

const mediaBodySchema = z.object({
  title: z.string().trim().min(2, 'Give the photo a title'),
  caption: z.string().trim().optional().default(''),
  imageUrl: z.string().trim().min(1, 'Image is required'),
  category: z.string().trim().optional().default('General'),
  year: z.string().trim().optional().default(''),
  event: z.string().trim().optional().nullable(),
  featured: z.coerce.boolean().optional().default(false),
  takenAt: optionalDate.optional().default(null),
});

router.get('/media', asyncHandler(async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category && category !== 'All') filter.category = category;
  const items = await Media.find(filter).sort({ takenAt: -1, createdAt: -1 }).lean();
  res.json({ items });
}));

router.post('/media', validate(mediaBodySchema), asyncHandler(async (req, res) => {
  const { event, takenAt, ...rest } = req.body;
  const media = await Media.create({
    ...rest,
    event: event && mongoose.isValidObjectId(event) ? event : null,
    takenAt: takenAt || new Date(),
  });
  await logAudit({ actor: req.user._id, action: 'media.create', entityType: 'media', entityId: media._id, newState: { title: media.title, imageUrl: media.imageUrl } });
  res.status(201).json({ media });
}));

router.patch('/media/:id', validate(mediaBodySchema.partial()), asyncHandler(async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) throw ApiError.notFound('Photo not found');
  const previousState = { title: media.title, category: media.category, featured: media.featured };
  if (req.body.event !== undefined) {
    req.body.event = req.body.event && mongoose.isValidObjectId(req.body.event) ? req.body.event : null;
  }
  Object.assign(media, req.body);
  await media.save();
  await logAudit({ actor: req.user._id, action: 'media.update', entityType: 'media', entityId: media._id, previousState, newState: { title: media.title, category: media.category, featured: media.featured } });
  res.json({ media });
}));

router.delete('/media/:id', asyncHandler(async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) throw ApiError.notFound('Photo not found');
  await media.deleteOne();
  await logAudit({ actor: req.user._id, action: 'media.delete', entityType: 'media', entityId: req.params.id, previousState: { title: media.title } });
  res.json({ deleted: true });
}));

/* ------------------------------- site content -------------------------------- */

const heroSlideSchema = z.object({
  image: z.string().trim().min(1),
  kicker: z.string().trim().optional().default(''),
  title: z.string().trim().optional().default(''),
  description: z.string().trim().optional().default(''),
  primary: z.object({ label: z.string(), to: z.string() }).optional(),
  secondary: z.object({ label: z.string(), to: z.string() }).nullable().optional(),
});

const siteBodySchema = z.object({
  // `heroTheme` used to pick a light or dark copy panel for the whole
  // carousel. The hero is now one full-bleed treatment with no panel setting,
  // so the field is accepted (older saved payloads still carry it) but the
  // client ignores it.
  heroTheme: z.enum(['light', 'dark']).optional(),
  heroSlides: z.array(heroSlideSchema).max(6).optional(),
  about: z.object({
    image: z.string().trim().optional().default(''),
    imageCaption: z.string().trim().optional().default(''),
    eyebrow: z.string().trim().optional().default(''),
    statement: z.string().trim().optional().default(''),
    paragraphs: z.array(z.string()).optional(),
    mottoText: z.string().trim().optional().default(''),
    mottoLabel: z.string().trim().optional().default(''),
  }).optional(),
  video: z.object({
    eyebrow: z.string().trim().optional().default(''),
    title: z.string().trim().optional().default(''),
    description: z.string().trim().optional().default(''),
    youtubeId: z.string().trim().optional().default(''),
    channelUrl: z.string().trim().optional().default(''),
    channelLabel: z.string().trim().optional().default(''),
  }).optional(),
  contact: z.object({
    email: z.string().trim().optional().default(''),
    address: z.string().trim().optional().default(''),
  }).optional(),
  socials: z.object({
    instagram: z.string().trim().optional().default(''),
    youtube: z.string().trim().optional().default(''),
    linkedin: z.string().trim().optional().default(''),
  }).optional(),
  footer: z.object({
    blurb: z.string().trim().optional().default(''),
  }).optional(),
  getInvolved: z.array(z.object({
    title: z.string().trim().min(1),
    text: z.string().trim().optional().default(''),
    to: z.string().trim().optional().default('/'),
  })).max(6).optional(),
});

router.get('/site', asyncHandler(async (_req, res) => {
  const setting = await Setting.findOne({ key: 'site' }).lean();
  res.json({ site: setting?.value || null });
}));

router.patch('/site', requireRole('admin'), validate(siteBodySchema), asyncHandler(async (req, res) => {
  const existing = await Setting.findOne({ key: 'site' }).lean();
  const base = existing?.value || {};
  // Deep-merge so saving one section (e.g. hero) never wipes the others.
  const merged = { ...base, ...req.body };
  if (req.body.about && base.about) merged.about = { ...base.about, ...req.body.about };
  if (req.body.video && base.video) merged.video = { ...base.video, ...req.body.video };
  if (req.body.contact && base.contact) merged.contact = { ...base.contact, ...req.body.contact };
  if (req.body.socials && base.socials) merged.socials = { ...base.socials, ...req.body.socials };
  if (req.body.footer && base.footer) merged.footer = { ...base.footer, ...req.body.footer };
  const setting = await Setting.findOneAndUpdate(
    { key: 'site' },
    { $set: { value: merged } },
    { new: true, upsert: true }
  );
  await logAudit({ actor: req.user._id, action: 'site.update', entityType: 'setting', entityId: 'site', newState: req.body });
  res.json({ site: setting.value });
}));

/* ----------------------------------- exports ---------------------------------- */

router.get('/export/:what', asyncHandler(async (req, res) => {
  const { what } = req.params;
  const { campaign: campaignSlug } = req.query;
  let rows = [];

  if (what === 'students') {
    const users = await User.find().sort({ createdAt: 1 });
    const points = await ImpactRecord.aggregate([{ $group: { _id: '$student', points: { $sum: '$points' }, activities: { $sum: 1 } } }]);
    const map = new Map(points.map((p) => [String(p._id), p]));
    rows = users.map((u) => ({
      Name: u.name, Email: u.email, StudentID: u.studentId, Branch: u.branch, Year: u.year,
      Role: u.role, TotalPoints: map.get(String(u._id))?.points || 0,
      VerifiedActivities: map.get(String(u._id))?.activities || 0, JoinedAt: u.createdAt?.toISOString?.() || '',
    }));
  } else if (what === 'registrations') {
    const regs = await Registration.find().populate('event', 'title category startDate').populate('student', 'name email studentId branch year');
    rows = regs.map((r) => ({
      Event: r.event?.title, Category: r.event?.category, EventDate: r.event?.startDate?.toISOString?.() || '',
      StudentName: r.student?.name, Email: r.student?.email, StudentID: r.student?.studentId,
      Branch: r.student?.branch, Year: r.student?.year, Status: r.status,
      Attendance: r.attendanceStatus, ReferrerEmail: r.referrerEmail,
      RegisteredAt: r.createdAt?.toISOString?.() || '', VerifiedAt: r.verifiedAt?.toISOString?.() || '',
    }));
  } else if (what === 'contributions') {
    const filter = {};
    if (campaignSlug && campaignSlug !== 'all') {
      const campaign = await Campaign.findOne({ slug: campaignSlug });
      if (campaign) filter.campaign = campaign._id;
    }
    const items = await Contribution.find(filter).populate('campaign', 'name slug').populate('student', 'name email studentId branch year');
    rows = items.map((c) => ({
      Campaign: c.campaign?.name, StudentName: c.student?.name, Email: c.student?.email, StudentID: c.student?.studentId,
      Branch: c.student?.branch, Year: c.student?.year, Type: c.type, Item: c.itemType, Quantity: c.quantity,
      Amount: c.amount ?? '', PaymentStatus: c.paymentStatus, DeliveryMode: c.deliveryMode,
      DropOffLocation: c.dropOffLocation, CollectionStatus: c.collectionStatus, ScheduledSlot: c.scheduledSlot,
      CollectedBy: c.collectedBy, VerificationStatus: c.verificationStatus, ReferrerEmail: c.referrerEmail,
      VolunteerRole: c.volunteerRole, CreatedAt: c.createdAt?.toISOString?.() || '', VerifiedAt: c.verifiedAt?.toISOString?.() || '',
    }));
  } else if (what === 'donations') {
    const filter = {};
    if (campaignSlug && campaignSlug !== 'all') {
      const event = await Event.findOne({ slug: campaignSlug });
      if (event) filter.event = event._id;
    }
    const items = await Donation.find(filter).populate('event', 'name slug');
    rows = items.map((d) => ({
      Reference: d.reference,
      Event: d.event?.name,
      Type: d.type === 'monetary' ? 'Monetary' : 'Stationery items',
      Name: d.donor?.name,
      Branch: d.donor?.branch,
      RollNo: d.donor?.rollNo,
      Mobile: d.donor?.mobile,
      Email: d.donor?.email,
      Amount: d.amount ?? '',
      Items: d.itemsText,
      ItemCount: d.itemCount ?? '',
      PaymentStatus: d.payment?.status,
      TransactionRef: d.payment?.reference,
      Status: d.status,
      CollectionDate: d.allotment?.date ? new Date(d.allotment.date).toISOString() : '',
      CollectionTime: d.allotment?.time,
      CollectionPlace: d.allotment?.place,
      Instructions: d.allotment?.instructions,
      ReminderSentAt: d.reminder?.sentAt ? new Date(d.reminder.sentAt).toISOString() : '',
      ReceivedAt: d.receivedAt ? new Date(d.receivedAt).toISOString() : '',
      VolunteerName: d.volunteer?.name,
      VolunteerBranch: d.volunteer?.branch,
      VolunteerRollNo: d.volunteer?.rollNo,
      VolunteerMobile: d.volunteer?.mobile,
      RejectReason: d.rejectReason,
      AdminNotes: d.adminNotes,
      CreatedAt: d.createdAt?.toISOString?.() || '',
    }));
  } else if (what === 'impact-records') {
    const items = await ImpactRecord.find().populate('student', 'name email studentId branch year');
    rows = items.map((r) => ({
      Student: r.student?.name, Email: r.student?.email, StudentID: r.student?.studentId,
      ActionType: r.actionType, Points: r.points, Title: r.title,
      VerifiedBy: r.verifiedBy, VerifiedAt: r.verifiedAt?.toISOString?.() || '',
    }));
  } else {
    throw ApiError.badRequest('Unknown export type');
  }

  const csv = toCSV(rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="nss-${what}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
}));

module.exports = router;
