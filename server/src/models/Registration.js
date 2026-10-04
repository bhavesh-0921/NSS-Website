const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['registered', 'cancelled'], default: 'registered' },
    attendanceStatus: { type: String, enum: ['pending', 'present', 'absent'], default: 'pending' },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

// One active registration per student per event (cancelling frees the slot)
registrationSchema.index(
  { event: 1, student: 1 },
  { unique: true, partialFilterExpression: { status: 'registered' } }
);

module.exports = mongoose.model('Registration', registrationSchema);
