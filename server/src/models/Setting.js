const mongoose = require('mongoose');

// Simple key/value settings. Used e.g. for platform stat overrides that the
// NSS team maintains with their verified figures (Admin → Reports).
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
