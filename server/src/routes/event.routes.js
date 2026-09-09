const router = require('express').Router();
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { logAudit } = require('../services/audit.service');
const { assertValidReferrer, createReferral, awardReferralsForSource } = require('../services/referral.service');

const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Event directory — status is derived from dates, so the directory never
// shows stale "upcoming" events that already ended.
router.get('/', asyncHandler(async (req, res) => {
  const { status = 'all', category, q } = req.query;
  const now = new Date();
  const filter = { isCancelled: false };
  if (status === 'upcoming') filter.startDate = { $gt: now };
  else if (status === 'ongoing') {
    filter.startDate = { $lte: now };
    filter.endDate = { $gte: now };
  } else if (status === 'completed') filter.endDate = { $lt: now };
  if (category && category !== 'All') filter.category = category;
  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { location: rx }];
  }

  const sortDir = status === 'completed' ? -1 : 1;
  // non-lean docs → schema toJSON virtuals (computedStatus, registrationState) apply
  const docs = await Event.find(filter).sort({ startDate: sortDir }).limit(60);

  // registration counts for the shown page
  const eventIds = docs.map((e) => e._id);
  const counts = await Registration.aggregate([
    { $match: { event: { $in: eventIds.map((id) => new mongoose.Types.ObjectId(String(id))) }, status: 'registered' } },
    { $group: { _id: '$event', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

  res.json({
    items: docs.map((e) => ({ ...e.toJSON(), registeredCount: countMap[String(e._id)] || 0 })),
    total: docs.length,
  });
}));

router.get('/:slug', asyncHandler(async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug });
  if (!event) throw ApiError.notFound('Event not found');

  const [registeredCount, relatedDocs] = await Promise.all([
    Registration.countDocuments({ event: event._id, status: 'registered' }),
    Event.find({ _id: { $ne: event._id }, category: event.category, isCancelled: false })
      .sort({ startDate: 1 })
      .limit(3),
  ]);

  let myRegistration = null;
  if (req.user) {
    myRegistration = await Registration.findOne({
      event: event._id,
      student: req.user._id,
      status: 'registered',
    });
  }

  res.json({ event, registeredCount, myRegistration, related: relatedDocs });
}));

router.post('/:slug/register', requireAuth, asyncHandler(async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug });
  if (!event) throw ApiError.notFound('Event not found');
  if (event.registrationState !== 'open') {
    throw ApiError.badRequest('Registration is closed for this event');
  }

  assertValidReferrer(req.body?.referrerEmail, req.user);

  const existing = await Registration.findOne({ event: event._id, student: req.user._id });
  if (existing && existing.status === 'registered') {
    throw ApiError.conflict('You are already registered for this event');
  }

  if (event.capacity > 0) {
    const count = await Registration.countDocuments({ event: event._id, status: 'registered' });
    if (count >= event.capacity) throw ApiError.conflict('This event is full');
  }

  let registration;
  if (existing) {
    existing.status = 'registered';
    registration = await existing.save();
  } else {
    registration = await Registration.create({
      event: event._id,
      student: req.user._id,
      referrerEmail: String(req.body?.referrerEmail || '').toLowerCase().trim(),
    });
  }

  if (registration.referrerEmail) {
    // sourceId is the registration itself → referrer gets points only when
    // THIS student's participation is verified
    await createReferral({
      referrerEmail: registration.referrerEmail,
      referredUser: req.user,
      sourceType: 'event',
      sourceId: registration._id,
    });
  }

  await logAudit({
    actor: req.user._id,
    action: 'event.register',
    entityType: 'registration',
    entityId: registration._id,
    newState: { event: event.title, student: req.user.email },
  });

  res.status(existing ? 200 : 201).json({ registration });
}));

router.delete('/:slug/register', requireAuth, asyncHandler(async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug });
  if (!event) throw ApiError.notFound('Event not found');
  const reg = await Registration.findOne({ event: event._id, student: req.user._id, status: 'registered' });
  if (!reg) throw ApiError.notFound('You are not registered for this event');
  if (event.computedStatus !== 'upcoming') {
    throw ApiError.badRequest('You can only cancel registration for upcoming events');
  }

  reg.status = 'cancelled';
  await reg.save();
  await logAudit({
    actor: req.user._id,
    action: 'event.cancel-registration',
    entityType: 'registration',
    entityId: reg._id,
    previousState: { status: 'registered' },
    newState: { status: 'cancelled' },
  });
  res.json({ ok: true });
}));

module.exports = router;
