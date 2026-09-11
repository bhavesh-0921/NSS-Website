const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const PointRule = require('../models/PointRule');
const Media = require('../models/Media');
const Report = require('../models/Report');
const Setting = require('../models/Setting');
const { getPlatformStats } = require('../services/stats.service');

// Site content (hero slides, about section, video) managed from the admin
// console. Falls back to nothing — the client keeps its bundled defaults when
// this returns an empty value, so the site never renders blank.
router.get('/site', asyncHandler(async (_req, res) => {
  const setting = await Setting.findOne({ key: 'site' }).lean();
  res.json({ site: setting?.value || null });
}));

router.get('/stats', asyncHandler(async (_req, res) => {
  res.json({ stats: await getPlatformStats() });
}));

// Point values are public so students understand how recognition works
router.get('/impact-rules', asyncHandler(async (_req, res) => {
  const rules = await PointRule.find().sort({ points: -1 }).lean();
  res.json({ rules });
}));

router.get('/media', asyncHandler(async (req, res) => {
  const { featured, category, limit = 24 } = req.query;
  const filter = {};
  if (featured === 'true') filter.featured = true;
  if (category && category !== 'All') filter.category = category;
  const items = await Media.find(filter).sort({ takenAt: -1 }).limit(Math.min(Number(limit) || 24, 60)).lean();
  res.json({ items });
}));

router.get('/reports', asyncHandler(async (_req, res) => {
  const items = await Report.find().sort({ publishedAt: -1 }).lean();
  res.json({ items });
}));

module.exports = router;
