const mongoose = require('mongoose');

const ROLES = ['student', 'volunteer', 'coordinator', 'admin'];

const userSchema = new mongoose.Schema(
  {
    googleId: { type: String, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    studentId: { type: String, trim: true, default: '' },
    name: { type: String, required: true, trim: true },
    branch: { type: String, trim: true, default: '' },
    year: { type: String, trim: true, default: '' },
    role: { type: String, enum: ROLES, default: 'student' },
    profilePhoto: { type: String, default: '' },
  },
  { timestamps: true }
);

// Never leak internals to clients
userSchema.methods.toSafeJSON = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    studentId: this.studentId,
    branch: this.branch,
    year: this.year,
    role: this.role,
    profilePhoto: this.profilePhoto,
    createdAt: this.createdAt,
  };
};

const User = mongoose.model('User', userSchema);
User.ROLES = ROLES;
module.exports = User;
