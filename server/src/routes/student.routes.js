const router = require('express').Router();
const Contribution = require('../models/Contribution');
const Registration = require('../models/Registration');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// Everything the student dashboard needs in one call.
// Participation counts only — there is no points, rank or leaderboard anywhere
// in this platform any more, so nothing here computes one.
router.get('/overview', asyncHandler(async (req, res) => {
  const regs = await Registration.find({ student: req.user._id }).populate('event');
  const now = new Date();

  const active = regs.filter((r) => r.event && !r.event.isCancelled);
  const registered = active.filter((r) => r.status === 'registered');
  const attended = active.filter((r) => r.attendanceStatus === 'present');

  const upcoming = registered
    .filter((r) => r.event && new Date(r.event.endDate) >= now)
    .sort((a, b) => new Date(a.event.startDate) - new Date(b.event.startDate));

  const pendingContributions = await Contribution.find({ student: req.user._id, verificationStatus: 'pending' })
    .populate('campaign', 'name slug image')
    .sort({ createdAt: -1 })
    .limit(5);

  res.json({
    summary: {
      totalActivities: attended.length,
      events: registered.length,
      attended: attended.length,
      upcoming: upcoming.length,
      campaigns: await Contribution.countDocuments({ student: req.user._id }),
    },
    nextEvent: upcoming[0]?.event || null,
    upcomingCount: upcoming.length,
    pendingContributions,
  });
}));

router.get('/registrations', asyncHandler(async (req, res) => {
  const regs = await Registration.find({ student: req.user._id }).populate('event');
  const sorted = regs
    .filter((r) => r.event)
    .sort((a, b) => new Date(b.event.startDate) - new Date(a.event.startDate));
  res.json({ items: sorted });
}));

router.get('/contributions', asyncHandler(async (req, res) => {
  const items = await Contribution.find({ student: req.user._id })
    .populate('campaign', 'name slug image')
    .sort({ createdAt: -1 });
  res.json({ items });
}));

module.exports = router;
