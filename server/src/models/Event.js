const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    longDescription: { type: String, default: '' },
    whyItMatters: { type: String, default: '' },
    whatStudentsDo: { type: String, default: '' },
    whoCanParticipate: { type: String, default: 'All MMMUT students' },
    category: { type: String, required: true, index: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    location: { type: String, default: 'MMMUT Campus, Gorakhpur' },
    capacity: { type: Number, default: 0 }, // 0 = unlimited
    image: { type: String, default: '' }, // legacy single image — fallback only
    // Card tile (events directory). Design at 1200x750 px (16:10). Rendered
    // cropped once via object-cover at aspect-[16/10] — identical on all devices.
    cardImage: { type: String, default: '' },
    // Detail-page banner. Design at 2400x900 px; keep text/logos inside the
    // centre 1600x600 px safe zone. Rendered object-cover centred:
    // aspect-[16/9] on mobile, lg:aspect-[21/9] on desktop — edges crop, centre survives.
    bannerImage: { type: String, default: '' },
    // Supporting photos. Gallery + report shots, shown full-frame via lightbox.
    // Stored through the platform image store as URLs, compressed in browser.
    gallery: { type: [{ type: String }], default: [] },
    registrationOpen: { type: Boolean, default: true },
    registrationDeadline: { type: Date, default: null },
    // Per-event toggle: hide the registration button/card entirely. Once the
    // date and time of an event are fixed there is often nothing to register
    // for (donation drives hide it automatically), so the admin can switch it
    // off at creation instead of fielding confused sign-ups.
    showRegistrationButton: { type: Boolean, default: true },
    isCancelled: { type: Boolean, default: false },
    tags: [{ type: String }], // related initiative slugs, e.g. 'aayansh'

    // AAYANSH'26 — the public donation drive. An event with `donation.enabled`
    // shows a "Donate" block on its page and accepts pledges through
    // /api/donations. Events without it keep the ordinary registration flow,
    // so switching this off restores an event to a plain event with one field.
    donation: {
      enabled: { type: Boolean, default: false },
      headline: { type: String, default: 'Give what you can — money or materials.' },
      intro: { type: String, default: '' },
      // monetary
      acceptsMoney: { type: Boolean, default: true },
      minAmount: { type: Number, default: 10 },
      maxAmount: { type: Number, default: 100000 },
      suggestedAmounts: { type: [{ type: Number }], default: [] },
      // stationery / material items
      acceptsItems: { type: Boolean, default: true },
      itemsLabel: { type: String, default: 'Stationery items' },
      itemsPlaceholder: {
        type: String,
        default: 'e.g. 20 notebooks, 15 pens, 10 geometry boxes, 5 erasers',
      },
      // collection logistics the admin allots per donor
      collectionPlaces: { type: [{ type: String }], default: [] },
      collectionWindows: { type: [{ type: String }], default: [] },
      // shown on the donate form; lets the team name the people donors can credit
      volunteerPrompt: {
        type: String,
        default: 'A student volunteer who encouraged you? (optional)',
      },
      receiptNote: { type: String, default: '' },
    },
    report: {
      summary: { type: String, default: '' },
      objectives: { type: String, default: '' },
      activities: { type: String, default: '' },
      impactNumbers: {
        participants: { type: Number, default: 0 },
        peopleReached: { type: Number, default: 0 },
        itemsCollected: { type: Number, default: 0 },
      },
      photos: [{ type: String }],
      pdfUrl: { type: String, default: '' },
      completedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

eventSchema.virtual('computedStatus').get(function () {
  if (this.isCancelled) return 'cancelled';
  const now = Date.now();
  if (this.endDate < now) return 'completed';
  if (this.startDate <= now) return 'ongoing';
  return 'upcoming';
});

eventSchema.virtual('registrationState').get(function () {
  if (this.isCancelled || !this.registrationOpen || this.showRegistrationButton === false) return 'closed';
  if (this.registrationDeadline && this.registrationDeadline < Date.now()) return 'closed';
  if (this.computedStatus === 'completed') return 'closed';
  return 'open';
});

eventSchema.set('toJSON', { virtuals: true });
eventSchema.index({ startDate: -1 });

module.exports = mongoose.model('Event', eventSchema);
