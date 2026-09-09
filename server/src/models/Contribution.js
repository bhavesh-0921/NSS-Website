const mongoose = require('mongoose');

// One record per student contribution to a campaign. The pipeline is:
//   physical pickup:  pending → scheduled → received → verified
//   physical dropoff: pending → received → verified
//   monetary:         pending payment → paid → verified (automatic)
//   volunteer:        pending → verified
const contributionSchema = new mongoose.Schema(
  {
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['physical', 'monetary', 'volunteer'], required: true },

    // physical
    itemType: { type: String, default: '' },
    quantity: { type: Number, default: 1 },
    deliveryMode: { type: String, enum: ['pickup', 'dropoff', 'none'], default: 'none' },
    address: { type: String, default: '' },
    preferredSlot: { type: String, default: '' },
    dropOffLocation: { type: String, default: '' },
    collectionStatus: {
      type: String,
      enum: ['not_required', 'not_scheduled', 'scheduled', 'received'],
      default: 'not_required',
    },
    scheduledSlot: { type: String, default: '' },
    collectedBy: { type: String, default: '' },

    // monetary
    amount: { type: Number, default: null },
    paymentProvider: { type: String, default: '' },
    paymentOrderId: { type: String, default: '' },
    paymentReference: { type: String, default: '' },
    paymentStatus: {
      type: String,
      enum: ['not_required', 'pending', 'paid', 'failed'],
      default: 'not_required',
    },

    // volunteer
    volunteerRole: { type: String, default: '' },
    availability: { type: String, default: '' },

    // verification
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    rejectNote: { type: String, default: '' },

    // referral captured at contribution time (see referral.service)
    referrerEmail: { type: String, lowercase: true, trim: true, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Contribution', contributionSchema);
