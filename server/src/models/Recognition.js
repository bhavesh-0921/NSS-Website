const mongoose = require('mongoose');

const recognitionSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['certificate', 'title', 'milestone', 'shoutout'], default: 'certificate' },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    sourceId: { type: String, default: '' },
    issuedBy: { type: String, default: 'NSS MMMUT' },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recognition', recognitionSchema);
