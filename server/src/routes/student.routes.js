const router = require('express').Router();
const ImpactRecord = require('../models/ImpactRecord');
const PointRule = require('../models/PointRule');
const Recognition = require('../models/Recognition');
const Contribution = require('../models/Contribution');
const Registration = require('../models/Registration');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { getStudentSummary, getRank, getLeaderboard } = require('../services/impact.service');

router.use(requireAuth);

const MILESTONES = [
  { points: 25, title: 'Seva Initiate', description: 'First steps in service' },
  { points: 100, title: 'Campus Connector', description: 'A consistent presence at NSS events' },
  { points: 250, title: 'Community Champion', description: 'Deep, sustained contribution' },
  { points: 500, title: 'Legacy of Service', description: 'Inspiring an entire batch' },
];

// Everything the student dashboard needs in one call
router.get('/overview', asyncHandler(async (req, res) => {
  const [summary, rank] = await Promise.all([
    getStudentSummary(req.user._id),
    getRank(req.user._id),
  ]);

  const now = new Date();
  const regs = await Registration.find({ student: req.user._id, status: 'registered' }).populate('event');
  const upcoming = regs
    .filter((r) => r.event && !r.event.isCancelled && new Date(r.event.endDate) >= now)
    .sort((a, b) => new Date(a.event.startDate) - new Date(b.event.startDate));

  const [pendingContributions, recentImpact, leaderboard] = await Promise.all([
    Contribution.find({ student: req.user._id, verificationStatus: 'pending' })
      .populate('campaign', 'name slug image')
      .sort({ createdAt: -1 })
      .limit(5),
    ImpactRecord.find({ student: req.user._id }).sort({ verifiedAt: -1 }).limit(6),
    getLeaderboard({ range: 'semester', limit: 5 }),
  ]);

  res.json({
    summary,
    rank,
    nextEvent: upcoming[0]?.event || null,
    upcomingCount: upcoming.length,
    pendingContributions,
    recentImpact,
    leaderboard,
  });
}));

router.get('/registrations', asyncHandler(async (req, res) => {
  const regs = await Registration.find({ student: req.user._id }).populate('event');
  const sorted = regs
    .filter((r) => r.event)
    .sort((a, b) => new Date(b.event.startDate) - new Date(a.event.startDate));
  res.json({ items: sorted });
}));

router.get('/impact', asyncHandler(async (req, res) => {
  const [summary, rank, records, rules] = await Promise.all([
    getStudentSummary(req.user._id),
    getRank(req.user._id),
    ImpactRecord.find({ student: req.user._id }).sort({ verifiedAt: -1 }).limit(200),
    PointRule.find().sort({ points: -1 }).lean(),
  ]);
  res.json({ summary, rank, records, rules });
}));

router.get('/achievements', asyncHandler(async (req, res) => {
  const [recognitions, summary] = await Promise.all([
    Recognition.find({ student: req.user._id }).sort({ issuedAt: -1 }),
    getStudentSummary(req.user._id),
  ]);
  const milestones = MILESTONES.map((m) => ({ ...m, achieved: summary.totalPoints >= m.points }));
  res.json({ recognitions, milestones, summary });
}));

router.get('/contributions', asyncHandler(async (req, res) => {
  const items = await Contribution.find({ student: req.user._id })
    .populate('campaign', 'name slug image')
    .sort({ createdAt: -1 });
  res.json({ items });
}));

module.exports = router;
