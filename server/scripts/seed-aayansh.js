/**
 * Creates (or refreshes) the AAYANSH'26 donation event.
 *
 * Deliberately SEPARATE from `npm run seed`. That seed ships zero content by
 * design — every event, campaign and photo is created by the team through the
 * admin console. This script is the one deliberate exception: AAYANSH'26 is a
 * real, dated campaign with a donation drive attached, and typing it in by hand
 * means guessing dates and getting the donation settings subtly wrong.
 *
 * It is IDEMPOTENT and NON-DESTRUCTIVE:
 *  - re-running never creates a second event (it matches on slug),
 *  - it never touches pledges, registrations or anything else,
 *  - `--force` rewrites the event's own fields (use after changing the config);
 *    without it, an existing event is left exactly as the admin configured it.
 *
 * Usage (from /server):
 *   npm run seed:aayansh           create if missing, leave alone if present
 *   npm run seed:aayansh -- --force  overwrite the event's own fields
 */
const mongoose = require('mongoose');
const env = require('../src/config/env');
const { connectDB } = require('../src/config/db');
const Event = require('../src/models/Event');

const SLUG = 'aayansh-26';

// Dates: the drive runs for a full month and stays active while it does. Adjust
// here (or in the admin console) to match the real calendar.
const startDate = new Date();
startDate.setHours(0, 0, 0, 0);
const endDate = new Date(startDate);
endDate.setMonth(endDate.getMonth() + 1);

const EVENT = {
  title: "AAYANSH'26 — Stationery Donation Drive",
  slug: SLUG,
  category: 'Education',
  description:
    'A month-long drive collecting monetary donations and stationery materials for schoolchildren who cannot afford them. Give what you can — money or materials.',
  longDescription:
    'AAYANSH is our annual giving drive. Students of MMMUT contribute in whichever way they can: a small monetary donation paid online, or stationery items handed over directly to the cell. Monetary contributions are paid through a secure gateway and recorded instantly. Item pledges go to the NSS team for review — once approved, a date, time and place are allotted for handover and the details are sent to you on WhatsApp.',
  whyItMatters:
    'A single notebook is the difference between a child attending class and falling behind permanently. The gap is widest at the secondary level, where notebooks, geometry boxes and writing instruments quietly decide who keeps up.',
  whatStudentsDo:
    'Donate online in any amount, or pledge stationery items. For item donations you will receive a reference number, then a WhatsApp message with your collection slot. Credit the student volunteer who inspired you, if any.',
  whoCanParticipate: 'All MMMUT students and faculty',
  location: 'NSS Cell, MMMUT Campus, Gorakhpur',
  startDate,
  endDate,
  capacity: 0,
  image: '/images/hero-aayansh.jpg',
  registrationOpen: true,
  // A donation drive takes no sign-ups — giving IS the way to take part —
  // so the registration button is hidden from the start.
  showRegistrationButton: false,
  isCancelled: false,
  tags: ['aayansh', 'education', 'donation'],
  donation: {
    enabled: true,
    headline: 'Give what you can — money or materials.',
    intro:
      'Contribute any amount online, or pledge stationery items for children who need them. Item pledges are collected at a date, time and place we allot for you.',
    acceptsMoney: true,
    minAmount: 10,
    maxAmount: 100000,
    suggestedAmounts: [100, 250, 500, 1000, 2000],
    acceptsItems: true,
    itemsLabel: 'Stationery items',
    itemsPlaceholder: 'e.g. 20 notebooks, 15 pens, 10 geometry boxes, 5 erasers',
    collectionPlaces: ['NSS Cell, MMMUT Campus, Gorakhpur'],
    collectionWindows: ['11:00 AM – 2:00 PM', '4:00 PM – 6:00 PM'],
    volunteerPrompt: 'A student volunteer who encouraged you? (optional)',
    receiptNote: '',
  },
};

async function run() {
  const force = process.argv.includes('--force');
  const existing = await Event.findOne({ slug: SLUG });

  if (existing && !force) {
    console.log(`[aayansh] event "${existing.title}" already exists — left untouched (use --force to overwrite).`);
    console.log('[aayansh] donation enabled:', Boolean(existing.donation?.enabled));
    return { created: false };
  }

  const doc = existing
    ? await Event.findOneAndUpdate({ slug: SLUG }, EVENT, { new: true, runValidators: true })
    : await Event.create(EVENT);

  console.log(existing ? '[aayansh] event updated' : `[aayansh] event created → /events/${doc.slug}`);
  console.log(`[aayansh] donate page → /events/${doc.slug}/donate`);
  return { created: !existing };
}

if (require.main === module) {
  (async () => {
    await connectDB();
    const r = await run();
    console.log('[aayansh] done:', JSON.stringify(r));
    process.exit(0);
  })().catch((e) => {
    console.error('[aayansh] failed:', e);
    process.exit(1);
  });
}

module.exports = { run, SLUG };