const mongoose = require('mongoose');

// Photo archive. Image URLs point at object storage (or the bundled public
// folder for now) — Google Drive must never act as the app's database.
const mediaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    caption: { type: String, default: '' },
    imageUrl: { type: String, required: true },
    category: { type: String, default: 'General' },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    year: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    takenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Media', mediaSchema);
