import { normalizeIndianMobile } from './whatsapp';

/**
 * Client-side mirror of the server's pledge validation.
 *
 * These exist to give instant feedback while typing, NOT to be the security
 * boundary — the server re-validates every field on POST and its message is what
 * gets shown if the two ever disagree. Keeping the two in step matters: a rule
 * only the server knows about looks like a broken form to the donor.
 */

export const RULES = {
  name: (v) => {
    const s = String(v || '').trim();
    if (!s) return 'Name is required';
    if (s.length < 2) return 'Enter your full name';
    if (s.length > 80) return 'This name is too long';
    if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u.test(s)) return 'Name contains unexpected characters';
    return '';
  },
  branch: (v) => {
    const s = String(v || '').trim();
    if (!s) return 'Branch is required';
    if (s.length > 60) return 'This branch name is too long';
    return '';
  },
  rollNo: (v) => {
    const s = String(v || '').trim();
    if (!s) return 'Roll number is required';
    if (s.length > 20) return 'Roll number looks too long';
    if (!/^[A-Za-z0-9][A-Za-z0-9\-\/ ]*$/.test(s)) return 'Only letters, digits, spaces, - and / are allowed';
    return '';
  },
  mobile: (v) => {
    const s = String(v || '').trim();
    if (!s) return 'Mobile number is required';
    if (normalizeIndianMobile(s).length !== 10) return 'Enter a 10-digit mobile number';
    if (!/^[6-9]/.test(normalizeIndianMobile(s))) return 'Indian mobile numbers start with 6, 7, 8 or 9';
    return '';
  },
  email: (v) => {
    const s = String(v || '').trim();
    if (!s) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return 'Enter a valid email address';
    if (s.length > 120) return 'This email address is too long';
    return '';
  },
  amount: (v, min = 10, max = 100000) => {
    const s = String(v ?? '').trim();
    if (!s) return 'Enter an amount';
    const n = Number(s);
    if (!Number.isFinite(n)) return 'Enter a valid amount';
    if (n <= 0) return 'Enter an amount greater than zero';
    if (n < min) return `The minimum contribution is ₹${min}`;
    if (n > max) return `The maximum contribution is ₹${max.toLocaleString('en-IN')}`;
    return '';
  },
  itemsText: (v) => {
    const s = String(v || '').trim();
    if (!s) return 'List the items you are contributing';
    if (s.length > 1000) return 'Please shorten this to 1000 characters';
    return '';
  },
  itemCount: (v) => {
    const s = String(v ?? '').trim();
    if (!s) return ''; // optional
    const n = Number(s);
    if (!Number.isFinite(n)) return 'Enter a number';
    if (n < 0) return 'This cannot be negative';
    if (n > 100000) return 'That looks too large — add a note instead';
    return '';
  },
  volunteer: (v) => {
    const s = String(v || '').trim();
    if (!s) return '';
    if (s.length > 80) return 'This name is too long';
    return '';
  },
};

/** Validates the donor identity block. Returns { field: message }. */
export function validateDonor(donor) {
  const errors = {};
  for (const key of ['name', 'branch', 'rollNo', 'mobile', 'email']) {
    const msg = RULES[key](donor[key]);
    if (msg) errors[key] = msg;
  }
  return errors;
}

/**
 * Validates the optional volunteer block. All-or-nothing: if the donor names a
 * volunteer, we need enough to actually contact and credit them, so a
 * half-filled volunteer is an error rather than silently-dropped data.
 *
 * Keys are namespaced `volunteerName` etc. because the volunteer shares field
 * names with the donor, and one error map feeds both blocks.
 */
export function validateVolunteer(volunteer) {
  const filled = ['name', 'branch', 'rollNo', 'mobile'].filter((k) => String(volunteer[k] || '').trim());
  if (filled.length === 0) return {};
  const errors = {};
  for (const key of ['name', 'branch', 'rollNo', 'mobile']) {
    const msg = RULES[key](volunteer[key]);
    if (msg) {
      const namespaced = `volunteer${key.charAt(0).toUpperCase()}${key.slice(1)}`;
      errors[namespaced] = `Volunteer — ${msg.charAt(0).toLowerCase()}${msg.slice(1)}`;
    }
  }
  return errors;
}

/**
 * Full pledge validation for the given type. `itemPhoto` is the compressed
 * data URL chosen on the details step — a stationery pledge needs at least one,
 * mirroring the server's pledgeSchema.
 */
export function validatePledge({ type, donor, volunteer, amount, itemsText, itemCount, itemPhoto }, cfg = {}) {
  const errors = { ...validateDonor(donor), ...validateVolunteer(volunteer) };
  if (type === 'monetary') {
    if (cfg.acceptsMoney === false) errors.type = 'This drive is not accepting monetary contributions';
    const msg = RULES.amount(amount, cfg.minAmount ?? 10, cfg.maxAmount ?? 100000);
    if (msg) errors.amount = msg;
  } else {
    if (cfg.acceptsItems === false) errors.type = 'This drive is not accepting item contributions';
    const msg = RULES.itemsText(itemsText);
    if (msg) errors.itemsText = msg;
    const c = RULES.itemCount(itemCount);
    if (c) errors.itemCount = c;
    if (!String(itemPhoto || '').trim()) {
      errors.itemPhoto = 'Add at least one photo of the items you are donating';
    }
  }
  return errors;
}