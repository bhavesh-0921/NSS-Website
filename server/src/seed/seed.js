/**
 * Seeds the platform. For now the public site presents ONE campaign:
 * AAYANSH 2026 (per the team's direction). The campaign engine is generic —
 * when PARARTH / GOONJ return, create them via POST /api/admin/campaigns
 * (Admin API) and they render everywhere automatically.
 *
 * IMPORTANT FOR THE TEAM: everything here is DEMO content. Replace the
 * statistics overrides and report figures with numbers verified by the NSS
 * core team before launch.
 *
 * Usage:
 *   npm run seed          (from /server) → reseeds, dropping existing data
 *   Auto-seeds on server boot when the in-memory dev database is empty.
 */
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Campaign = require('../models/Campaign');
const Contribution = require('../models/Contribution');
const PointRule = require('../models/PointRule');
const Recognition = require('../models/Recognition');
const Referral = require('../models/Referral');
const Media = require('../models/Media');
const Report = require('../models/Report');
const Setting = require('../models/Setting');
const ImpactRecord = require('../models/ImpactRecord');
const { awardImpact } = require('../services/impact.service');
const { createReferral, awardReferralsForSource } = require('../services/referral.service');
const { createOrder } = require('../services/payment.service');

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

function daysFromNow(n, hour = 10, minute = 0) {
  const d = new Date(NOW + n * DAY);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function slotLabel(date, time) {
  return `${date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · ${time}`;
}

const BRANCHES = {
  CSE: 'Computer Science & Engineering',
  ECE: 'Electronics & Communication Engineering',
  ME: 'Mechanical Engineering',
  CE: 'Civil Engineering',
  EE: 'Electrical Engineering',
  IT: 'Information Technology',
};

async function runSeed({ fresh = false } = {}) {
  if (fresh) {
    await mongoose.connection.dropDatabase();
    console.log('[seed] database dropped');
  } else if ((await User.countDocuments()) > 0) {
    console.log('[seed] data already present — skipping (use --fresh to reseed)');
    return false;
  }

  /* ------------------------------ point rules ----------------------------- */
  await PointRule.create([
    { actionType: 'blood_donation', points: 50, description: 'Verified blood donation at an NSS camp' },
    { actionType: 'campaign_volunteer', points: 30, description: 'Volunteering in a campaign (collection, packing, distribution...)' },
    { actionType: 'campaign_contribution', points: 25, description: 'A verified contribution to an NSS campaign' },
    { actionType: 'event_participation', points: 20, description: 'Verified participation in an NSS event' },
    { actionType: 'influence', points: 10, description: 'Your referral completed a verified action' },
    { actionType: 'manual', points: 0, description: 'Manually awarded by NSS core (rare)', active: false },
  ]);

  /* --------------------------------- users -------------------------------- */
  const admin = await User.create({
    email: 'nss.admin@mmmut.ac.in', name: 'NSS MMMUT Core', role: 'admin', branch: 'Faculty & Staff', year: '',
  });
  await User.create({
    email: 'ananya@mmmut.ac.in', name: 'Ananya Singh', role: 'coordinator', studentId: '2101101', branch: BRANCHES.CSE, year: '4th Year',
  });

  const mk = (email, name, studentId, branch, year) =>
    User.create({ email, name, studentId, branch, year, role: 'student' });
  const bhavesh = await mk('bhavesh@mmmut.ac.in', 'Bhavesh Yadav', '2301318', BRANCHES.CSE, '2nd Year');
  const ishita = await mk('ishita@mmmut.ac.in', 'Ishita Verma', '2201421', BRANCHES.ECE, '3rd Year');
  const rohan = await mk('rohan@mmmut.ac.in', 'Rohan Gupta', '2302542', BRANCHES.ME, '2nd Year');
  const priya = await mk('priya@mmmut.ac.in', 'Priya Sharma', '2101876', BRANCHES.CE, '4th Year');
  const aditya = await mk('aditya@mmmut.ac.in', 'Aditya Kumar', '2401123', BRANCHES.EE, '1st Year');
  const neha = await mk('neha@mmmut.ac.in', 'Neha Singh', '2201789', BRANCHES.CSE, '3rd Year');
  const kartik = await mk('kartik@mmmut.ac.in', 'Kartik Rai', '2302256', BRANCHES.IT, '2nd Year');
  const sneha = await mk('sneha@mmmut.ac.in', 'Sneha Patel', '2401650', BRANCHES.ECE, '1st Year');
  const vivek = await mk('vivek@mmmut.ac.in', 'Vivek Tiwari', '2102418', BRANCHES.ME, '4th Year');
  const aarav = await mk('aarav@mmmut.ac.in', 'Aarav Mishra', '2402311', BRANCHES.CSE, '1st Year');

  /* ------------------------------- campaigns ------------------------------ */

  const aayanshSlots = [5, 6, 7, 12, 13].map((d, i) =>
    slotLabel(daysFromNow(d), i % 2 === 0 ? '5:00–7:00 PM' : '10:00 AM–12:00 PM')
  );

  const aayansh = await Campaign.create({
    name: 'AAYANSH 2026',
    slug: 'aayansh',
    tagline: 'A Diwali of dignity, for everyone.',
    description:
      'AAYANSH is NSS MMMUT\'s Diwali donation drive. While our campus lights up, thousands of families in the villages around us celebrate with almost nothing. AAYANSH collects stationery kits, books, blankets, toys and sweets — and funds for them — sorted and packed by student volunteers, and distributed in the week before Diwali.',
    cause:
      'For a child in Ghoshia, Diwali is often just another evening. A new notebook, a box of crayons or a sweet shared by a neighbour changes what the festival means. Every contribution — one kit or twenty — is packed by volunteers and hand-delivered before Diwali night.',
    image: '/images/hero-aayansh.jpg',
    startDate: daysFromNow(0, 0, 1), endDate: daysFromNow(45, 23),
    type: 'donation',
    configuration: {
      acceptsPhysical: true, acceptsMonetary: true, acceptsVolunteer: true,
      itemTypes: ['Stationery Kits', 'Story Books', 'Blankets', 'Toys & Games', 'Sweets & Dry Rations', 'Candles & Diyas', 'Other'],
      suggestedAmounts: [101, 251, 501, 1001],
      minAmount: 10, maxAmount: 50000,
      pickupSlots: aayanshSlots,
      dropOffLocations: [
        { name: 'NSS Office, New Gallery Building, MMMUT', description: 'Weekdays 9 AM – 5 PM' },
        { name: 'Kalyani Bhawan Desk, MMMUT Gate 2', description: 'Weekdays 10 AM – 4 PM' },
      ],
      volunteerRoles: ['Collection Volunteer', 'Sorting & Packing', 'Distribution Team', 'Logistics & Transport', 'Documentation & Media'],
    },
  });

  /* ------------------------------ contributions ---------------------------- */

  async function verifiedContribution(student, type, extra = {}) {
    const c = await Contribution.create({
      campaign: aayansh._id, student: student._id, type,
      verificationStatus: 'verified', verifiedAt: daysFromNow(-1), verifiedBy: admin._id,
      ...extra,
    });
    await awardImpact({
      studentId: student._id,
      actionType: type === 'volunteer' ? 'campaign_volunteer' : 'campaign_contribution',
      sourceType: 'contribution', sourceId: c._id,
      title: `Contributed to ${aayansh.name}`, verifiedBy: 'seed',
      metadata: { campaign: 'aayansh', type },
    });
    await awardReferralsForSource({ sourceType: 'campaign', sourceId: c._id });
    return c;
  }

  // verified physical (dropoff) — bhavesh
  await verifiedContribution(bhavesh, 'physical', {
    itemType: 'Stationery Kits', quantity: 5, deliveryMode: 'dropoff',
    dropOffLocation: 'NSS Office, New Gallery Building, MMMUT', collectionStatus: 'received',
  });
  // scheduled pickup — ishita
  await Contribution.create({
    campaign: aayansh._id, student: ishita._id, type: 'physical',
    itemType: 'Blankets', quantity: 2, deliveryMode: 'pickup',
    address: 'Boys Hostel-7, Room 118, MMMUT Campus', preferredSlot: aayanshSlots[0],
    collectionStatus: 'scheduled', scheduledSlot: aayanshSlots[0], collectedBy: 'Rohan (Collection Volunteer)',
  });
  // paid + auto-verified monetary — rohan
  const rohanOrder = await createOrder({ amount: 501, receipt: 'seed_rohan' });
  const rohanC = await Contribution.create({
    campaign: aayansh._id, student: rohan._id, type: 'monetary', amount: 501,
    paymentProvider: rohanOrder.provider, paymentOrderId: rohanOrder.orderId, paymentReference: rohanOrder.orderId,
    paymentStatus: 'paid', verificationStatus: 'verified', verifiedAt: daysFromNow(-1), verifiedBy: null,
  });
  await awardImpact({ studentId: rohan._id, actionType: 'campaign_contribution', sourceType: 'contribution', sourceId: rohanC._id, title: `Contributed ₹501 to AAYANSH 2026`, verifiedBy: 'seed', metadata: { amount: 501 } });
  // volunteer pending — priya
  await Contribution.create({
    campaign: aayansh._id, student: priya._id, type: 'volunteer',
    volunteerRole: 'Distribution Team', availability: 'Weekends before Diwali',
    collectionStatus: 'not_required',
  });
  // pickup not scheduled (queue demo) — neha, referred by ishita
  const nehaC = await Contribution.create({
    campaign: aayansh._id, student: neha._id, type: 'physical',
    itemType: 'Story Books', quantity: 10, deliveryMode: 'pickup',
    address: 'Girls Hostel-3, Room 204, MMMUT Campus', preferredSlot: aayanshSlots[1],
    collectionStatus: 'not_scheduled', referrerEmail: 'ishita@mmmut.ac.in',
  });
  await createReferral({ referrerEmail: 'ishita@mmmut.ac.in', referredUser: neha, sourceType: 'campaign', sourceId: nehaC._id });
  // pending payment — kartik, referred by bhavesh
  const kartikOrder = await createOrder({ amount: 101, receipt: 'seed_kartik' });
  const kartikC = await Contribution.create({
    campaign: aayansh._id, student: kartik._id, type: 'monetary', amount: 101,
    paymentProvider: kartikOrder.provider, paymentOrderId: kartikOrder.orderId, paymentStatus: 'pending',
    collectionStatus: 'not_required', referrerEmail: 'bhavesh@mmmut.ac.in',
  });
  await createReferral({ referrerEmail: 'bhavesh@mmmut.ac.in', referredUser: kartik, sourceType: 'campaign', sourceId: kartikC._id });
  // dropoff not received — sneha
  await Contribution.create({
    campaign: aayansh._id, student: sneha._id, type: 'physical',
    itemType: 'Candles & Diyas', quantity: 4, deliveryMode: 'dropoff',
    dropOffLocation: 'Kalyani Bhawan Desk, MMMUT Gate 2', collectionStatus: 'not_scheduled',
  });
  // volunteer — vivek
  await Contribution.create({
    campaign: aayansh._id, student: vivek._id, type: 'volunteer',
    volunteerRole: 'Sorting & Packing', availability: 'Weekday evenings',
    collectionStatus: 'not_required',
  });
  // scheduled pickup — aditya
  await Contribution.create({
    campaign: aayansh._id, student: aditya._id, type: 'physical',
    itemType: 'Toys & Games', quantity: 3, deliveryMode: 'pickup',
    address: 'Boys Hostel-2, Room 031, MMMUT Campus', preferredSlot: aayanshSlots[2],
    collectionStatus: 'scheduled', scheduledSlot: aayanshSlots[2], collectedBy: 'Priya (Collection Volunteer)',
  });
  // paid + verified — aarav
  const aaravOrder = await createOrder({ amount: 251, receipt: 'seed_aarav' });
  const aaravC = await Contribution.create({
    campaign: aayansh._id, student: aarav._id, type: 'monetary', amount: 251,
    paymentProvider: aaravOrder.provider, paymentOrderId: aaravOrder.orderId, paymentReference: aaravOrder.orderId,
    paymentStatus: 'paid', verificationStatus: 'verified', verifiedAt: daysFromNow(-1), verifiedBy: null,
  });
  await awardImpact({ studentId: aarav._id, actionType: 'campaign_contribution', sourceType: 'contribution', sourceId: aaravC._id, title: `Contributed ₹251 to AAYANSH 2026`, verifiedBy: 'seed', metadata: { amount: 251 } });

  /* ------------------------------- recognition ----------------------------- */

  await Recognition.create([
    {
      student: bhavesh._id, type: 'title', title: 'Volunteer of the Month — August 2026',
      description: 'Outstanding work across collection desks during the first week of AAYANSH.',
      issuedAt: daysFromNow(-10),
    },
    {
      student: bhavesh._id, type: 'certificate', title: 'AAYANSH Contributor 2025',
      description: 'Contribution verified in AAYANSH 2025.', issuedAt: daysFromNow(-300),
    },
    {
      student: ishita._id, type: 'title', title: 'Volunteer of the Month — July 2026',
      description: 'Led the summer community outreach programme.', issuedAt: daysFromNow(-40),
    },
    {
      student: priya._id, type: 'certificate', title: 'Best Camp Volunteer — 2026',
      description: 'Nominated by the visiting medical team.', issuedAt: daysFromNow(-90),
    },
  ]);

  /* ---------------------------------- media -------------------------------- */

  await Media.create([
    { title: 'AAYANSH collection desk', caption: 'Volunteers sorting contributions at the NSS office.', imageUrl: '/images/hero-aayansh.jpg', category: 'AAYANSH', featured: true, year: '2026-27' },
    { title: 'The volunteer team', caption: 'The team that makes it all happen.', imageUrl: '/images/about-team.jpg', category: 'General', featured: true, year: '2026-27' },
    { title: 'At the drive', caption: 'Students contributing at the collection desk.', imageUrl: '/images/hero-welcome.jpg', category: 'AAYANSH', featured: true, year: '2026-27' },
    { title: 'Community evening', caption: 'An evening with the adopted community.', imageUrl: '/images/goonj.jpg', category: 'General', featured: false, year: '2025-26' },
    { title: 'Winter collection — last year', caption: 'Woollens collected in the previous winter drive.', imageUrl: '/images/pararth.jpg', category: 'General', featured: false, year: '2025-26' },
  ]);

  /* --------------------------------- reports ------------------------------- */

  await Report.create([
    {
      title: 'NSS MMMUT Annual Report', year: '2025-26', type: 'annual',
      summary: '32 activities, 520 registered volunteers and an estimated 14,500 people reached across adopted villages and the campus.',
      coverImage: '/images/hero-welcome.jpg', pdfUrl: '',
      stats: { events: 32, volunteers: 520, peopleReached: 14500 },
    },
    {
      title: 'NSS MMMUT Annual Report', year: '2024-25', type: 'annual',
      summary: '26 activities including the first AAYANSH drive; 410 registered volunteers.',
      coverImage: '/images/about-team.jpg', pdfUrl: '',
      stats: { events: 26, volunteers: 410, peopleReached: 9800 },
    },
  ]);

  /* ------------------------------ stat overrides --------------------------- */
  // ⚠️ REPLACE WITH NUMBERS VERIFIED BY THE NSS CORE TEAM before launch.
  // Editable in Admin → Reports → Platform Statistics.
  await Setting.create({
    key: 'stats',
    value: { studentsEngaged: 520, eventsConducted: 34, peopleReached: 14500, contributionsVerified: 1200 },
  });

  const counts = {
    users: await User.countDocuments(),
    campaigns: await Campaign.countDocuments(),
    contributions: await Contribution.countDocuments(),
    impactRecords: await ImpactRecord.countDocuments(),
    referrals: await Referral.countDocuments(),
    recognitions: await Recognition.countDocuments(),
  };
  console.log('[seed] done:', JSON.stringify(counts));
  return true;
}

/** Auto-seed on first boot. Works for the in-memory dev DB AND an empty hosted
 *  (Atlas) DB. Safe to call on every cold start: it no-ops as soon as the DB is
 *  non-empty (it checks the user count each time). */
async function seedIfEmpty() {
  if ((await User.countDocuments()) > 0) return false;
  console.log('[seed] empty database detected — seeding demo data');
  await runSeed({ fresh: false });
  return true;
}

if (require.main === module) {
  (async () => {
    await connectDB();
    const fresh = process.argv.includes('--fresh');
    await runSeed({ fresh });
    console.log('[seed] complete. If you used the in-memory DB, keep the server running to keep the data.');
    process.exit(0);
  })().catch((e) => {
    console.error('[seed] failed:', e);
    process.exit(1);
  });
}

module.exports = { runSeed, seedIfEmpty };
