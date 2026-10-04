/**
 * WhatsApp helpers shared by the donate form, the status page and the admin
 * console. Mirrors `server/src/services/whatsapp.service.js` — the server stays
 * the source of truth and builds the authoritative message; these exist only so
 * the UI can normalise a number for display without a round trip.
 */

/** Strips +91 / 0 prefixes and spaces down to the bare 10 digits. */
export function normalizeIndianMobile(mobile) {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

/** Readable form for the UI, e.g. 98765 43210. */
export function prettyMobile(mobile) {
  const d = normalizeIndianMobile(mobile);
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : String(mobile || '');
}

/** A ready-to-send wa.me link; empty when the number is not a valid mobile. */
export function whatsappLink(mobile, message = '') {
  const d = normalizeIndianMobile(mobile);
  if (d.length !== 10) return '';
  return `https://wa.me/91${d}?text=${encodeURIComponent(message)}`;
}