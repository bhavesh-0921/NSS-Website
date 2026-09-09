const mongoose = require('mongoose');

// Student A influences Student B to act. The referral is created when B
// registers/contributes and names A; it is only AWARDED after B's action is
// verified. Guards: no self-referral, one referral per action, referrer must
// resolve to a real MMMUT account.
const referralSchema = new mongoose.Schema(
  {
    referrer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    referrerEmail: { type: String, lowercase: true, trim: true },
    referred: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sourceType: { type: String, enum: ['event', 'campaign'], required: true },
    // event → registration id; campaign → contribution id
    sourceId: { type: mongoose.Schema.Types.ObjectId, required: true },
    status: { type: String, enum: ['pending', 'awarded', 'rejected'], default: 'pending' },
    pointsAwarded: { type: Number, default: 0 },
    awardedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

referralSchema.index({ referred: 1, sourceType: 1, sourceId: 1 }, { unique: true });

module.exports = mongoose.model('Referral', referralSchema);
