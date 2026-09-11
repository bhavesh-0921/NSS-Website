const mongoose = require('mongoose');

// Uploaded binary image storage. Vercel/serverless filesystems are read-only,
// so photos uploaded from the admin console are persisted in MongoDB and
// served through GET /api/images/:id. Images are capped well below 5 MB and
// the browser compresses before upload, so document sizes stay small.
const imageSchema = new mongoose.Schema(
  {
    filename: { type: String, default: 'image' },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Image', imageSchema);
