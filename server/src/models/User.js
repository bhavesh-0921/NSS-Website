const mongoose = require('mongoose');

// Three roles, two privilege levels: `admin` is the operations console, and
// `faculty` / `student` are the same member tier — identical access, only the
// label differs. There is no separate faculty power level on purpose.
const ROLES = ['student', 'faculty', 'admin'];

// Roles from the old four-role model, mapped onto the current one. Folding them
// forward in a pre-validate hook means a stale document in an existing database
// can never fail validation (and lock its owner out of the portal) before
// `npm run migrate-roles` gets a chance to rewrite it.
const LEGACY_ROLES = { volunteer: 'student', coordinator: 'faculty' };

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
    role: normalizeRole(this.role),
    profilePhoto: this.profilePhoto,
    createdAt: this.createdAt,
  };
};

// Maps a stored role onto one of the three current roles. Anything unrecognised
// (including a legacy value and a hand-edited/garbled string) falls back to
// `student`, the least-privileged member tier — never to `admin`.
function normalizeRole(role) {
  if (ROLES.includes(role)) return role;
  return LEGACY_ROLES[role] || 'student';
}

// Rewrites a legacy role to its current equivalent on every save, so an account
// that last logged in before the three-role change heals itself instead of
// throwing a validation error the next time it touches its profile.
userSchema.pre('validate', function foldLegacyRole(next) {
  if (this.role && !ROLES.includes(this.role)) this.role = normalizeRole(this.role);
  next();
});

const User = mongoose.model('User', userSchema);
User.ROLES = ROLES;
// Exported for `scripts/migrate-roles.js` so the one-off database rewrite and the
// live model can never drift apart on what a legacy role means.
User.LEGACY_ROLES = LEGACY_ROLES;
User.normalizeRole = normalizeRole;
module.exports = User;
