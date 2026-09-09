const mongoose = require('mongoose');

// Reusable campaign engine: AAYANSH is the first instance, PARARTH and GOONJ
// reuse the same collection with different configuration.
const campaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    cause: { type: String, default: '' },
    image: { type: String, default: '' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    type: { type: String, enum: ['donation', 'event-series', 'other'], default: 'donation' },
    isCancelled: { type: Boolean, default: false },
    configuration: {
      acceptsPhysical: { type: Boolean, default: true },
      acceptsMonetary: { type: Boolean, default: true },
      acceptsVolunteer: { type: Boolean, default: true },
      itemTypes: [{ type: String }],
      suggestedAmounts: [{ type: Number }],
      minAmount: { type: Number, default: 10 },
      maxAmount: { type: Number, default: 100000 },
      pickupSlots: [{ type: String }],
      dropOffLocations: [{ name: String, description: String }],
      volunteerRoles: [{ type: String }],
      subEvents: [{ name: String, description: String }], // for GOONJ-type campaigns
    },
  },
  { timestamps: true }
);

campaignSchema.virtual('computedStatus').get(function () {
  if (this.isCancelled) return 'cancelled';
  const now = Date.now();
  if (this.endDate < now) return 'completed';
  if (this.startDate <= now) return 'active';
  return 'upcoming';
});

campaignSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Campaign', campaignSchema);
