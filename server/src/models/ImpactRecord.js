const mongoose = require('mongoose');

// A verified action. Records are ONLY created when the action has been
// verified (attendance marked, payment confirmed, contribution verified...).
// The unique index below makes point awarding idempotent — no double points.
const impactRecordSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actionType: {
      type: String,
      enum: ['event_participation', 'blood_donation', 'campaign_contribution', 'campaign_volunteer', 'influence', 'manual'],
      required: true,
    },
    sourceType: {
      type: String,
      enum: ['registration', 'contribution', 'referral', 'admin'],
      required: true,
    },
    sourceId: { type: mongoose.Schema.Types.ObjectId, required: true },
    points: { type: Number, required: true, min: 0 },
    title: { type: String, required: true }, // human-readable, e.g. "Participated: Blood Donation Drive"
    verificationStatus: { type: String, enum: ['verified'], default: 'verified' },
    verifiedBy: { type: String, default: 'system' }, // 'system:payment' | 'system:attendance' | user id
    verifiedAt: { type: Date, default: Date.now },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

impactRecordSchema.index(
  { student: 1, actionType: 1, sourceType: 1, sourceId: 1 },
  { unique: true }
);

module.exports = mongoose.model('ImpactRecord', impactRecordSchema);
