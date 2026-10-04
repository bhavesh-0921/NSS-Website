/**
 * WhatsApp reminder helper for donation collection slots.
 *
 * The platform does NOT send WhatsApp messages itself — that would mean holding
 * a Meta Business account and template approvals, and it would move the cell's
 * official number out of the volunteers' hands. Instead:
 *
 *   1. The admin panel is given a ready-to-send `https://wa.me/...` link with
 *      the date, time and place already written into the message body.
 *   2. The admin taps it, WhatsApp opens with the donor's number and the text
 *      pre-filled — one tap to send, from the cell's own number.
 *   3. The API records that the reminder went out, so nobody sends it twice.
 *
 * If the team later wants true automation, this module is the single place to
 * swap in the official WhatsApp Cloud API — the rest of the pipeline is
 * unchanged.
 */

const DEFAULT_TEMPLATE = [
  'Hello {name},',
  '',
  'This is the NSS cell, MMMUT. Thank you for your donation pledge to {event} (ref {reference}).',
  '',
  'Your {kind} has been accepted and the collection is scheduled as follows:',
  '• Date: {date}',
  '• Time: {time}',
  '• Place: {place}',
  '',
  '{instructions}',
  '',
  'Please carry the items you pledged, ready to hand over, at the time above. If that slot does not suit you, reply to this message and we will reschedule you.',
  '',
  '— NSS MMMUT',
].join('\n');

/** Indian mobiles: 10 digits starting 6-9, tolerating +91 / 0 prefixes and spaces. */
function normalizeIndianMobile(mobile) {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

function formatSlot({ date, time, place }) {
  const bits = [];
  if (date) {
    bits.push(
      new Date(date).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    );
  }
  if (time) bits.push(time);
  if (place) bits.push(place);
  return bits.join(' · ');
}

/**
 * Builds the message body for a donation's collection reminder.
 * `eventTitle` is passed in so the service stays free of model imports.
 */
function buildReminderMessage(donation, eventTitle, template = DEFAULT_TEMPLATE) {
  const a = donation.allotment || {};
  return template
    .replace(/\{name\}/g, donation.donor?.name || 'there')
    .replace(/\{event\}/g, eventTitle || 'the donation drive')
    .replace(/\{reference\}/g, donation.reference || '')
    .replace(/\{kind\}/g, donation.type === 'monetary' ? 'donation' : 'items pledge')
    .replace(/\{date\}/g, a.date ? new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'to be confirmed')
    .replace(/\{time\}/g, a.time || 'to be confirmed')
    .replace(/\{place\}/g, a.place || 'to be confirmed')
    .replace(/\{instructions\}/g, a.instructions || 'Kindly bring the items you pledged.');
}

/**
 * Returns { mobile, message, link } for one donation. `link` opens WhatsApp with
 * the text pre-filled; `message` is what the admin copies if they prefer to
 * send it from a different chat or add a photo.
 */
function buildReminder(donation, eventTitle) {
  const mobile = normalizeIndianMobile(donation.donor?.mobile);
  const message = buildReminderMessage(donation, eventTitle);
  return {
    mobile,
    message,
    link: mobile.length === 10 ? `https://wa.me/91${mobile}?text=${encodeURIComponent(message)}` : '',
  };
}

module.exports = { normalizeIndianMobile, formatSlot, buildReminderMessage, buildReminder, DEFAULT_TEMPLATE };