const Setting = require('../models/Setting');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Contribution = require('../models/Contribution');

// The five numbers the homepage "Impact in Numbers" section shows.
const STAT_KEYS = ['studentsEngaged', 'eventsConducted', 'peopleReached', 'volunteerSignups', 'contributionsVerified'];

async function getPlatformStats() {
  const now = new Date();
  const [students, events, registrations, contributions, reachedAgg] = await Promise.all([
    User.countDocuments(),
    Event.countDocuments({ isCancelled: false, endDate: { $lt: now } }),
    Registration.countDocuments({ status: 'registered' }),
    Contribution.countDocuments({ verificationStatus: 'verified' }),
    Event.aggregate([
      { $match: { isCancelled: false } },
      { $group: { _id: null, total: { $sum: '$report.impactNumbers.peopleReached' } } },
    ]),
  ]);

  const computed = {
    studentsEngaged: students,
    eventsConducted: events,
    volunteerSignups: registrations,
    contributionsVerified: contributions,
    peopleReached: reachedAgg[0]?.total || 0,
  };

  // Team-maintained overrides (verified figures that predate the platform).
  const overrideDoc = await Setting.findOne({ key: 'stats' });
  const overrides = overrideDoc?.value || {};
  const clean = {};
  for (const key of STAT_KEYS) {
    if (overrides[key] !== null && overrides[key] !== undefined && overrides[key] !== '') {
      clean[key] = overrides[key];
    }
  }

  return { ...computed, ...clean, computed, hasOverrides: Object.keys(clean).length > 0 };
}

async function setStatOverrides(overrides) {
  const value = {};
  for (const key of STAT_KEYS) {
    if (overrides[key] === null || overrides[key] === undefined || overrides[key] === '') continue;
    value[key] = Number(overrides[key]);
  }
  await Setting.findOneAndUpdate({ key: 'stats' }, { key: 'stats', value }, { upsert: true, new: true });
  return getPlatformStats();
}

module.exports = { getPlatformStats, setStatOverrides, STAT_KEYS };
