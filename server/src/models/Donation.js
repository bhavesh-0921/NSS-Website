const mongoose = require('mongoose');

/**
 * A public donation pledge to a donation-enabled event (AAYANSH'26).
 *
 * Deliberately SEPARATE from the older Campaign/Contribution engine: that one
 * requires a verified student profile, while this one is lighter — any
 * signed-in student pledges from their own account (identity comes from the
 * login, contact details are typed once). Same ideas (payment orders, an admin
 * state machine, an audit trail), different lifecycle and different audience.
 *
 * Pipeline (both types):
 *   submitted → allotted (admin fixes date + time + place) → received (approved)
 *   submitted → rejected
 *
 * Monetary donations additionally pass through the payment gateway:
 *   submitted (payment pending) → submitted (payment paid) → received
 */
const donorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    branch: { type: String, required: true, trim: true },
    rollNo: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
  },
  { _id: false }
);

// The student volunteer who persuaded this donor to take part. Optional, and
// deliberately captured as plain text rather than a User reference: the
// volunteer may never have a portal account.
const volunteerSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true },
    branch: { type: String, default: '', trim: true },
    rollNo: { type: String, default: '', trim: true },
    mobile: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const allotmentSchema = new mongoose.Schema(
  {
    date: { type: Date, default: null },
    time: { type: String, default: '' },
    place: { type: String, default: '' },
    instructions: { type: String, default: '' },
    allottedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    allottedAt: { type: Date, default: null },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },

    // Human-facing id printed on the receipt and quoted back on WhatsApp.
    // Doubles as the capability token for the public status lookup.
    reference: { type: String, required: true, unique: true, uppercase: true, trim: true },

    // The signed-in account that made this pledge. Pledging requires sign-in,
    // so every donation is attributable — no anonymous walk-ins.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },

    type: { type: String, enum: ['monetary', 'items'], required: true, index: true },
    donor: { type: donorSchema, required: true },
    volunteer: { type: volunteerSchema, default: () => ({}) },

    // monetary
    amount: { type: Number, default: null },

    // items — free text is the source of truth ("what is donated as text"),
    // itemCount is the headline number the team reports.
    itemsText: { type: String, default: '' },
    itemCount: { type: Number, default: null },
    // Photo the donor took of their items — REQUIRED for stationery pledges
    // (at least one). A URL into whichever store is active: Cloudinary's
    // secure_url in production, or /api/images/<id> for the MongoDB fallback
    // used in dev.
    image: { type: String, default: '' },

    // gateway — mirrors the campaign engine, stores ids only, never card data
    payment: {
      provider: { type: String, default: '' },
      orderId: { type: String, default: '' },
      reference: { type: String, default: '' },
      status: {
        type: String,
        enum: ['not_required', 'pending', 'paid', 'failed'],
        default: 'not_required',
      },
      paidAt: { type: Date, default: null },
    },

    // 'not_required' once an items pledge has been allotted a collection slot.
    status: {
      type: String,
      enum: ['submitted', 'allotted', 'received', 'rejected'],
      default: 'submitted',
      index: true,
    },

    allotment: { type: allotmentSchema, default: () => ({}) },

    // Receipt handover — who physically took the items in, and when.
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    receivedAt: { type: Date, default: null },

    // WhatsApp reminder bookkeeping. The platform never sends a message on its
    // own; the admin panel hands the admin a ready-to-send link and logs the
    // send, so the reminder stays inside the cell's own official number.
    reminder: {
      sentAt: { type: Date, default: null },
      channel: { type: String, default: '' },
      note: { type: String, default: '' },
    },

    adminNotes: { type: String, default: '' },
    rejectReason: { type: String, default: '' },
  },
  { timestamps: true }
);

/** The row the NSS team works through, in queue order. */
donationSchema.index({ event: 1, status: 1, createdAt: 1 });

/**
 * Public projection — everything a donor is allowed to see about their own
 * pledge, including the allotted date/time/place. Payment secrets, internal
 * admin notes and reject reasons are deliberately excluded.
 */
donationSchema.methods.toPublicJSON = function () {
  return {
    _id: this._id,
    reference: this.reference,
    type: this.type,
    donor: {
      name: this.donor?.name,
      branch: this.donor?.branch,
      rollNo: this.donor?.rollNo,
      mobile: this.donor?.mobile,
      email: this.donor?.email,
    },
    volunteer: this.volunteer,
    amount: this.amount,
    itemsText: this.itemsText,
    itemCount: this.itemCount,
    image: this.image,
    payment: {
      provider: this.payment?.provider,
      orderId: this.payment?.orderId,
      status: this.payment?.status,
      paidAt: this.payment?.paidAt,
    },
    status: this.status,
    allotment: this.allotment
      ? {
          date: this.allotment.date,
          time: this.allotment.time,
          place: this.allotment.place,
          instructions: this.allotment.instructions,
          allottedAt: this.allotment.allottedAt,
        }
      : null,
    receivedAt: this.receivedAt,
    reminder: { sentAt: this.reminder?.sentAt },
    rejectReason: this.status === 'rejected' ? this.rejectReason : '',
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('Donation', donationSchema);