const mongoose = require('mongoose');

// Institutional memory: annual reports, event reports, campaign reports.
const reportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    year: { type: String, required: true, index: true }, // e.g. '2025-26'
    type: { type: String, enum: ['annual', 'event', 'campaign'], default: 'annual' },
    summary: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },
    stats: { type: mongoose.Schema.Types.Mixed, default: {} },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
