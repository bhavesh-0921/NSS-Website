const mongoose = require('mongoose');
const ImpactRecord = require('../models/ImpactRecord');
const PointRule = require('../models/PointRule');

let ruleCache = { data: null, at: 0 };

async function getRules() {
  if (ruleCache.data && Date.now() - ruleCache.at < 30_000) return ruleCache.data;
  const rules = await PointRule.find({ active: true }).lean();
  ruleCache = { data: rules, at: Date.now() };
  return rules;
}

function invalidateRuleCache() {
  ruleCache = { data: null, at: 0 };
}

/**
 * Awards points for a verified action. Idempotent: the unique index on
 * (student, actionType, sourceType, sourceId) means the same action can
 * never be awarded twice. Returns { record, created, points }.
 */
async function awardImpact({ studentId, actionType, sourceType, sourceId, title, metadata = {}, verifiedBy = 'system' }) {
  const existing = await ImpactRecord.findOne({ student: studentId, actionType, sourceType, sourceId });
  if (existing) return { record: existing, created: false, points: existing.points };

  const rules = await getRules();
  const rule = rules.find((r) => r.actionType === actionType);
  const points = rule ? rule.points : 0;
  if (!points) return { record: null, created: false, points: 0 };

  const record = await ImpactRecord.create({
    student: studentId,
    actionType,
    sourceType,
    sourceId,
    points,
    title,
    verifiedBy,
    metadata,
  });
  return { record, created: true, points };
}

async function getStudentSummary(studentId) {
  const rows = await ImpactRecord.aggregate([
    { $match: { student: new mongoose.Types.ObjectId(String(studentId)) } },
    { $group: { _id: '$actionType', points: { $sum: '$points' }, count: { $sum: 1 } } },
  ]);
  const byType = Object.fromEntries(rows.map((r) => [r._id, r]));
  const totalPoints = rows.reduce((s, r) => s + r.points, 0);
  const totalActivities = rows.reduce((s, r) => s + r.count, 0);
  return {
    totalPoints,
    totalActivities,
    events: byType.event_participation?.count || 0,
    bloodDonations: byType.blood_donation?.count || 0,
    campaigns: (byType.campaign_contribution?.count || 0) + (byType.campaign_volunteer?.count || 0),
    influenceActions: byType.influence?.count || 0,
    breakdown: rows.map((r) => ({ actionType: r._id, points: r.points, count: r.count })),
  };
}

async function getRank(studentId) {
  const totals = await ImpactRecord.aggregate([
    { $group: { _id: '$student', points: { $sum: '$points' } } },
    { $sort: { points: -1, _id: 1 } },
  ]);
  const idx = totals.findIndex((t) => String(t._id) === String(studentId));
  return idx === -1 ? null : idx + 1;
}

const WINDOWS = {
  monthly: () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  },
  semester: () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() - 6, 1);
  },
  yearly: () => {
    // academic year starts in July
    const d = new Date();
    return d.getMonth() >= 6
      ? new Date(d.getFullYear(), 6, 1)
      : new Date(d.getFullYear() - 1, 6, 1);
  },
  overall: () => null,
};

async function getLeaderboard({ range = 'overall', limit = 20 } = {}) {
  const since = WINDOWS[range]?.() ?? null;
  const match = since ? { verifiedAt: { $gte: since } } : {};
  const rows = await ImpactRecord.aggregate([
    { $match: match },
    { $group: { _id: '$student', points: { $sum: '$points' }, activities: { $sum: 1 } } },
    { $sort: { points: -1, activities: -1 } },
    { $limit: limit },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    {
      $project: {
        _id: 0,
        studentId: '$_id',
        name: '$user.name',
        branch: '$user.branch',
        year: '$user.year',
        profilePhoto: '$user.profilePhoto',
        points: 1,
        activities: 1,
      },
    },
  ]);
  return rows.map((r, i) => ({ rank: i + 1, ...r }));
}

module.exports = { awardImpact, getStudentSummary, getRank, getLeaderboard, getRules, invalidateRuleCache };
