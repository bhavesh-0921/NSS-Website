const mongoose = require('mongoose');

// Configurable point values — never hardcode point amounts elsewhere.
const pointRuleSchema = new mongoose.Schema(
  {
    actionType: {
      type: String,
      enum: ['event_participation', 'blood_donation', 'campaign_contribution', 'campaign_volunteer', 'influence', 'manual'],
      required: true,
      unique: true,
    },
    points: { type: Number, required: true, min: 0 },
    active: { type: Boolean, default: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PointRule', pointRuleSchema);
