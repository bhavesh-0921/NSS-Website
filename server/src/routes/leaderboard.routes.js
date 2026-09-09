const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const { getLeaderboard, getStudentSummary, getRank } = require('../services/impact.service');

// Public read: rank, name, branch/year, verified points and activity counts.
// Money is deliberately absent — recognition is for service, not donations.
router.get('/', asyncHandler(async (req, res) => {
  const range = ['monthly', 'semester', 'yearly', 'overall'].includes(req.query.range)
    ? req.query.range
    : 'overall';
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const entries = await getLeaderboard({ range, limit });

  let me = null;
  if (req.user) {
    const [summary, rank] = await Promise.all([getStudentSummary(req.user._id), getRank(req.user._id)]);
    me = { rank, ...summary };
  }

  res.json({ range, entries, me });
}));

module.exports = router;
