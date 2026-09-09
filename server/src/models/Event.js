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
    image: { type: String, default: '' },
    registrationOpen: { type: Boolean, default: true },
    registrationDeadline: { type: Date, default: null },
    isCancelled: { type: Boolean, default: false },
    tags: [{ type: String }], // related initiative slugs, e.g. 'aayansh'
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
  if (this.isCancelled || !this.registrationOpen) return 'closed';
  if (this.registrationDeadline && this.registrationDeadline < Date.now()) return 'closed';
  if (this.computedStatus === 'completed') return 'closed';
  return 'open';
});

eventSchema.set('toJSON', { virtuals: true });
eventSchema.index({ startDate: -1 });

module.exports = mongoose.model('Event', eventSchema);
