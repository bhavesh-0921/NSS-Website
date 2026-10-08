/**
 * End-to-end tests for the AAYANSH'26 donation drive, against a RUNNING server.
 * Usage:  npm run smoke:donations        (from /server, with the API on :4000)
 *
 * Walks the pipeline the cell actually runs:
 *   signed-in pledge (items) → admin allot → WhatsApp reminder → mark received
 *   signed-in pledge (money) → gateway payment → admin list → CSV export
 * plus the guards: sign-in required, validation, the two-factor status lookup,
 * and the rule that items cannot be marked received before a slot exists.
 *
 * Assumes the AAYANSH event exists (`npm run seed:aayansh`); it creates its own
 * pledges with unique roll numbers so it is safe to run repeatedly.
 */
const BASE = process.env.SMOKE_BASE || 'http://localhost:4000';
const SLUG = 'aayansh-26';
const ADMIN_EMAIL = (process.env.SMOKE_ADMIN_EMAIL || '2025021122@mmmut.ac.in').toLowerCase();

let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} — ${name}${cond || !extra ? '' : ` :: ${extra}`}`);
  if (!cond) failures += 1;
}

const uniq = String(Date.now()).slice(-6);
const sAdmin = { cookies: {} };

async function req(path, { method = 'GET', body, session } = {}) {
  const s = session || { cookies: {} };
  const cookie = Object.entries(s.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  for (const c of res.headers.getSetCookie ? res.headers.getSetCookie() : []) {
    const [pair] = c.split(';');
    const eq = pair.indexOf('=');
    s.cookies[pair.slice(0, eq).trim()] = pair.slice(eq + 1);
  }
  return { status: res.status, data: await res.json().catch(() => null) };
}

const donor = (over = {}) => ({
  name: 'Asha Verma',
  branch: 'Computer Science & Engineering',
  rollNo: `9${uniq}`,
  mobile: '9876543210',
  email: `asha${uniq}@mmmut.ac.in`,
  ...over,
});

/**
 * A donor with a roll number unique to this run. The public donor counter
 * de-duplicates by roll number on purpose — the same student pledging twice is
 * one donor — so each pledge in the suite needs its own roll to be counted.
 */
let rollSeq = 0;
const freshDonor = (over = {}) => donor({ rollNo: `9${uniq}${(rollSeq += 1)}`, ...over });

// A real 1x1 px PNG. Stationery pledges now REQUIRE at least one photo, so
// every items pledge in this suite carries one; the guard check below proves
// that submitting without it is rejected.
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=';

async function main() {
  console.log(`\n— AAYANSH'26 donation smoke against ${BASE} —\n`);

  // ---- public config ----
  const cfg = await req(`/api/donations/${SLUG}/config`);
  check('GET /donations/:slug/config → 200', cfg.status === 200);
  check('donation drive is enabled', cfg.data?.donation?.enabled === true);
  check('accepts both money and items', cfg.data?.donation?.acceptsMoney === true && cfg.data?.donation?.acceptsItems === true);

  // The public counters are lifetime totals, so they only move by what THIS run
  // adds. Baselining here keeps the suite re-runnable against a drive that has
  // been collecting pledges all along, instead of demanding an empty database.
  const before = cfg.data?.stats || {};
  const beforeItemsReceived = before.itemsCollected || 0;

  // ---- pledging requires sign-in ----
  // Identity comes from the account, not the form: every pledge in this suite
  // is filed as one dev-logged-in student. Rolls still differ per pledge, so
  // the roll-de-duplicated donor counter behaves exactly as before.
  const sDonor = { cookies: {} };
  await req('/api/auth/dev', { method: 'POST', body: { email: `asha${uniq}@mmmut.ac.in`, name: 'Asha Verma' }, session: sDonor });

  const anon = await req(`/api/donations/${SLUG}/pledge`, {
    method: 'POST',
    body: { type: 'items', donor: donor(), itemsText: '5 exam pads', imageDataUrl: TINY_PNG },
  });
  check('pledge without sign-in → 401', anon.status === 401, `got ${anon.status}`);

  // ---- validation guards ----
  const noFields = await req(`/api/donations/${SLUG}/pledge`, { method: 'POST', body: { type: 'items', donor: {} }, session: sDonor });
  check('empty donor → 400', noFields.status === 400, `got ${noFields.status}`);
  check('empty donor reports a field error', /required/i.test(noFields.data?.message || ''), noFields.data?.message);

  const badMobile = await req(`/api/donations/${SLUG}/pledge`, { method: 'POST', body: { type: 'items', donor: donor({ mobile: '12345' }) }, session: sDonor });
  check('invalid mobile → 400', badMobile.status === 400 && /mobile/i.test(badMobile.data?.message || ''), badMobile.data?.message);

  const badEmail = await req(`/api/donations/${SLUG}/pledge`, { method: 'POST', body: { type: 'items', donor: donor({ email: 'not-an-email' }) }, session: sDonor });
  check('invalid email → 400', badEmail.status === 400 && /email/i.test(badEmail.data?.message || ''), badEmail.data?.message);

  const noItems = await req(`/api/donations/${SLUG}/pledge`, { method: 'POST', body: { type: 'items', donor: donor() }, session: sDonor });
  check('items pledge with no list → 400', noItems.status === 400 && /items/i.test(noItems.data?.message || ''), noItems.data?.message);

  const noPhoto = await req(`/api/donations/${SLUG}/pledge`, {
    method: 'POST',
    body: { type: 'items', donor: donor(), itemsText: '5 exam pads', imageDataUrl: '' },
    session: sDonor,
  });
  check('items pledge with no photo → 400', noPhoto.status === 400 && /photo/i.test(noPhoto.data?.message || ''), noPhoto.data?.message);

  const noAmount = await req(`/api/donations/${SLUG}/pledge`, { method: 'POST', body: { type: 'monetary', donor: donor() }, session: sDonor });
  check('money pledge with no amount → 400', noAmount.status === 400 && /amount/i.test(noAmount.data?.message || ''), noAmount.data?.message);

  const tooSmall = await req(`/api/donations/${SLUG}/pledge`, { method: 'POST', body: { type: 'monetary', donor: donor(), amount: 5 }, session: sDonor });
  check('amount below minimum → 400', tooSmall.status === 400 && /minimum/i.test(tooSmall.data?.message || ''), tooSmall.data?.message);

  const tooBig = await req(`/api/donations/${SLUG}/pledge`, { method: 'POST', body: { type: 'monetary', donor: donor(), amount: 999999 }, session: sDonor });
  check('amount above maximum → 400', tooBig.status === 400 && /maximum/i.test(tooBig.data?.message || ''), tooBig.data?.message);

  const badEvent = await req('/api/donations/does-not-exist/config');
  check('unknown event → 404', badEvent.status === 404);

  // ---- items pledge, WITH an optional volunteer ----
  const items = await req(`/api/donations/${SLUG}/pledge`, {
    method: 'POST',
    body: {
      type: 'items',
      donor: freshDonor({ mobile: '9876500001' }),
      itemsText: '20 notebooks, 15 pens, 10 geometry boxes',
      itemCount: 45,
      imageDataUrl: TINY_PNG,
      volunteer: { name: 'Rohan Singh', branch: 'Electronics', rollNo: `8${uniq}`, mobile: '9876500002' },
    },
    session: sDonor,
  });
  check('items pledge accepted → 201', items.status === 201, JSON.stringify(items.data).slice(0, 120));
  const itemsDonation = items.data?.donation;
  check('items pledge gets a reference', /^AAYANSH26-[A-Z2-9]{6}$/.test(itemsDonation?.reference || ''), itemsDonation?.reference);
  check('items pledge starts as submitted', itemsDonation?.status === 'submitted');
  check('items pledge stores the item text', /notebooks/.test(itemsDonation?.itemsText || ''));
  check('items pledge stores the item count', itemsDonation?.itemCount === 45);
  check('items pledge stores the photo as an image URL', /^\/api\/images\/|https?:\/\//.test(itemsDonation?.image || ''), itemsDonation?.image);
  check('optional volunteer is captured', itemsDonation?.volunteer?.name === 'Rohan Singh');
  check('mobile is normalised to 10 digits', itemsDonation?.donor?.mobile === '9876500001');
  check('no payment object for an items pledge', itemsDonation?.payment?.status === 'not_required');
  check('no payment instructions returned', items.data?.payment === null);

  // the public payload must not leak internal fields
  check('public payload hides admin notes', itemsDonation?.adminNotes === undefined);

  // ---- the volunteer is genuinely optional ----
  const noVolunteer = await req(`/api/donations/${SLUG}/pledge`, {
    method: 'POST',
    body: { type: 'items', donor: freshDonor({ mobile: '9876500003' }), itemsText: '5 notebooks', imageDataUrl: TINY_PNG },
    session: sDonor,
  });
  check('items pledge without a volunteer → 201', noVolunteer.status === 201);
  check('volunteer is empty when not given', !noVolunteer.data?.donation?.volunteer?.name);

  // ---- status lookup needs BOTH reference and mobile ----
  const ref = itemsDonation.reference;
  const noMobile = await req(`/api/donations/${SLUG}/pledge/${ref}`);
  check('status lookup without mobile → 403', noMobile.status === 403, `got ${noMobile.status}`);

  const wrongMobile = await req(`/api/donations/${SLUG}/pledge/${ref}?mobile=9999999999`);
  check('status lookup with wrong mobile → 403', wrongMobile.status === 403, `got ${wrongMobile.status}`);

  const lookup = await req(`/api/donations/${SLUG}/pledge/${ref}?mobile=9876500001`);
  check('status lookup with reference + mobile → 200', lookup.status === 200);
  check('status shows submitted before review', lookup.data?.donation?.status === 'submitted');
  check('no slot visible before allotment', !lookup.data?.donation?.allotment?.date);

  // ---- admin auth ----
  await req('/api/auth/dev', { method: 'POST', body: { email: ADMIN_EMAIL, name: 'Smoke Admin' }, session: sAdmin });
  const adminProbe = await req('/api/admin/donations', { session: sAdmin });
  check('admin can list donations → 200', adminProbe.status === 200, `got ${adminProbe.status}`);
  check('list includes our pledge', (adminProbe.data?.items || []).some((d) => d.reference === ref));
  check('list computes stats', typeof adminProbe.data?.stats?.total === 'number');

  const guestList = await req('/api/admin/donations');
  check('anonymous cannot list donations → 401', guestList.status === 401, `got ${guestList.status}`);

  const stranger = { cookies: {} };
  await req('/api/auth/dev', { method: 'POST', body: { email: `nobody${uniq}@gmail.com`, name: 'Not Admin' }, session: stranger });
  const strangerPatch = await req(`/api/admin/donations/${itemsDonation._id}`, {
    method: 'PATCH',
    body: { action: 'receive' },
    session: stranger,
  });
  check('a signed-in non-admin cannot allot or receive → 403', strangerPatch.status === 403, `got ${strangerPatch.status}`);

  const id = itemsDonation._id;

  // ---- items cannot be received before a slot exists ----
  const earlyReceive = await req(`/api/admin/donations/${id}`, { method: 'PATCH', body: { action: 'receive' }, session: sAdmin });
  check('items cannot be received before a slot → 400', earlyReceive.status === 400 && /slot/i.test(earlyReceive.data?.message || ''), earlyReceive.data?.message);

  const noPlace = await req(`/api/admin/donations/${id}`, {
    method: 'PATCH',
    body: { action: 'allot', date: '2026-10-20', time: '11:00 AM' },
    session: sAdmin,
  });
  check('allot without a place → 400', noPlace.status === 400 && /place/i.test(noPlace.data?.message || ''), noPlace.data?.message);

  const badAction = await req(`/api/admin/donations/${id}`, { method: 'PATCH', body: { action: 'nonsense' }, session: sAdmin });
  check('unknown action → 400', badAction.status === 400);

  // ---- allot → whatsapp reminder → received ----
  const allot = await req(`/api/admin/donations/${id}`, {
    method: 'PATCH',
    body: {
      action: 'allot',
      date: '2026-10-20',
      time: '11:00 AM – 2:00 PM',
      place: 'NSS Cell, MMMUT Campus',
      instructions: 'Please carry the items in a bag.',
    },
    session: sAdmin,
  });
  check('allot → 200', allot.status === 200, JSON.stringify(allot.data).slice(0, 140));
  check('status becomes allotted', allot.data?.donation?.status === 'allotted');
  check('allotment stores date/time/place', Boolean(allot.data?.donation?.allotment?.date && allot.data?.donation?.allotment?.time && allot.data?.donation?.allotment?.place));
  check('API returns a WhatsApp link', /^https:\/\/wa\.me\/919876500001\?text=/.test(allot.data?.reminder?.link || ''));
  const msg = allot.data?.reminder?.message || '';
  check('reminder message names the donor', msg.includes('Asha Verma'));
  check('reminder message carries the date', msg.includes('20 October 2026'));
  check('reminder message carries the time', msg.includes('11:00 AM'));
  check('reminder message carries the place', msg.includes('NSS Cell'));
  check('reminder message quotes the reference', msg.includes(ref));

  const afterAllot = await req(`/api/donations/${SLUG}/pledge/${ref}?mobile=9876500001`);
  check('donor now sees the allotted slot', Boolean(afterAllot.data?.donation?.allotment?.date));
  check('reminder not yet marked sent', !afterAllot.data?.reminderSentAt);

  const remind = await req(`/api/admin/donations/${id}`, { method: 'PATCH', body: { action: 'mark-reminder-sent' }, session: sAdmin });
  check('mark reminder sent → 200', remind.status === 200);
  check('reminder timestamp recorded', Boolean(remind.data?.donation?.reminder?.sentAt));

  const afterRemind = await req(`/api/donations/${SLUG}/pledge/${ref}?mobile=9876500001`);
  check('donor can see the reminder was sent', Boolean(afterRemind.data?.reminderSentAt));

  const receive = await req(`/api/admin/donations/${id}`, { method: 'PATCH', body: { action: 'receive' }, session: sAdmin });
  check('mark received → 200', receive.status === 200);
  check('status becomes received', receive.data?.donation?.status === 'received');
  check('received timestamp recorded', Boolean(receive.data?.donation?.receivedAt));

  const twice = await req(`/api/admin/donations/${id}`, { method: 'PATCH', body: { action: 'receive' }, session: sAdmin });
  check('receiving twice → 400', twice.status === 400 && /already/i.test(twice.data?.message || ''), twice.data?.message);

  const rejectReceived = await req(`/api/admin/donations/${id}`, { method: 'PATCH', body: { action: 'reject', reason: 'changed mind' }, session: sAdmin });
  check('cannot reject a received donation → 400', rejectReceived.status === 400, `got ${rejectReceived.status}`);

  const receivedLookup = await req(`/api/donations/${SLUG}/pledge/${ref}?mobile=9876500001`);
  check('donor sees received', receivedLookup.data?.donation?.status === 'received');

  // ---- monetary pledge + mock gateway ----
  const money = await req(`/api/donations/${SLUG}/pledge`, {
    method: 'POST',
    body: { type: 'monetary', donor: freshDonor({ mobile: '9876500004' }), amount: 500 },
    session: sDonor,
  });
  check('money pledge accepted → 201', money.status === 201);
  const moneyDonation = money.data?.donation;
  check('money pledge starts payment pending', moneyDonation?.payment?.status === 'pending');
  check('money pledge returns a gateway order', Boolean(money.data?.payment?.orderId));
  check('mock provider is reported in dev', money.data?.payment?.provider === 'mock');

  const wrongOrder = await req(`/api/donations/${SLUG}/pledge/${moneyDonation.reference}/payment`, {
    method: 'POST',
    body: { orderId: 'some_other_order' },
    session: sDonor,
  });
  check('payment with a mismatched order → 400', wrongOrder.status === 400 && /mismatch/i.test(wrongOrder.data?.message || ''), wrongOrder.data?.message);

  const paid = await req(`/api/donations/${SLUG}/pledge/${moneyDonation.reference}/payment`, {
    method: 'POST',
    body: { orderId: money.data.payment.orderId },
    session: sDonor,
  });
  check('payment confirm → 200', paid.status === 200, JSON.stringify(paid.data).slice(0, 140));
  check('payment marked paid', paid.data?.donation?.payment?.status === 'paid');

  // the transaction reference is deliberately NOT in the public payload, so read
  // it back through the admin list to confirm it was stored server-side
  const afterPay = await req('/api/admin/donations?type=monetary', { session: sAdmin });
  const paidRow = (afterPay.data?.items || []).find((d) => d.reference === moneyDonation.reference);
  check('transaction reference stored', Boolean(paidRow?.payment?.reference), JSON.stringify(paidRow?.payment));
  check('public payload hides the transaction reference', paid.data?.donation?.payment?.reference === undefined);

  const paidAgain = await req(`/api/donations/${SLUG}/pledge/${moneyDonation.reference}/payment`, {
    method: 'POST',
    body: { orderId: money.data.payment.orderId },
    session: sDonor,
  });
  check('payment confirm is idempotent', paidAgain.status === 200 && paidAgain.data?.alreadyPaid === true);

  const payItems = await req(`/api/donations/${SLUG}/pledge/${ref}/payment`, { method: 'POST', body: {}, session: sDonor });
  check('cannot pay an items pledge → 400', payItems.status === 400);

  // a stranger's account cannot pay someone else's pledge
  const strangerPay = await req(`/api/donations/${SLUG}/pledge/${moneyDonation.reference}/payment`, {
    method: 'POST',
    body: { orderId: money.data.payment.orderId },
  });
  check('anonymous cannot pay → 401', strangerPay.status === 401, `got ${strangerPay.status}`);

  // ---- public counters reflect what this run has added so far ----
  // NB: this runs BEFORE the reject/re-allot pledges below are created, so the
  // expected movement is the 3 donors and 2 item pledges made up to this point.
  const finalCfg = await req(`/api/donations/${SLUG}/config`);
  const after = finalCfg.data?.stats || {};
  check('counters add 3 donors', (after.donors - (before.donors || 0)) === 3, `went ${before.donors} → ${after.donors}`);
  check('counters add the money raised', (after.fundsRaised - (before.fundsRaised || 0)) === 500, `went ${before.fundsRaised} → ${after.fundsRaised}`);
  check('counters add 2 item pledges', (after.itemsDonations - (before.itemsDonations || 0)) === 2, `went ${before.itemsDonations} → ${after.itemsDonations}`);
  check('counters add items received', (after.itemsCollected - beforeItemsReceived) === 45, `went ${beforeItemsReceived} → ${after.itemsCollected}`);

  // ---- reject path ----
  const bad = await req(`/api/donations/${SLUG}/pledge`, {
    method: 'POST',
    body: { type: 'items', donor: freshDonor({ mobile: '9876500005' }), itemsText: 'used notebooks', imageDataUrl: TINY_PNG },
    session: sDonor,
  });
  const badId = bad.data?.donation?._id;
  const noReason = await req(`/api/admin/donations/${badId}`, { method: 'PATCH', body: { action: 'reject' }, session: sAdmin });
  check('reject without a reason → 400', noReason.status === 400 && /reason/i.test(noReason.data?.message || ''), noReason.data?.message);

  const rejected = await req(`/api/admin/donations/${badId}`, {
    method: 'PATCH',
    body: { action: 'reject', reason: 'Items are not new enough for distribution.' },
    session: sAdmin,
  });
  check('reject with a reason → 200', rejected.status === 200);
  check('status becomes rejected', rejected.data?.donation?.status === 'rejected');

  const rejectedLookup = await req(`/api/donations/${SLUG}/pledge/${bad.data.donation.reference}?mobile=9876500005`);
  check('donor sees the reject reason', /not new enough/.test(rejectedLookup.data?.donation?.rejectReason || ''));

  const rejectAllot = await req(`/api/admin/donations/${badId}`, {
    method: 'PATCH',
    body: { action: 'allot', date: '2026-10-20', time: '10:00 AM', place: 'X' },
    session: sAdmin,
  });
  check('cannot allot a rejected pledge → 400', rejectAllot.status === 400);

  // ---- re-allocating clears the reminder flag ----
  const second = await req(`/api/donations/${SLUG}/pledge`, {
    method: 'POST',
    body: { type: 'items', donor: freshDonor({ mobile: '9876500006' }), itemsText: '10 pens', imageDataUrl: TINY_PNG },
    session: sDonor,
  });
  const secondId = second.data.donation._id;
  await req(`/api/admin/donations/${secondId}`, {
    method: 'PATCH',
    body: { action: 'allot', date: '2026-10-20', time: '11:00 AM', place: 'NSS Cell' },
    session: sAdmin,
  });
  await req(`/api/admin/donations/${secondId}`, { method: 'PATCH', body: { action: 'mark-reminder-sent' }, session: sAdmin });
  const reallot = await req(`/api/admin/donations/${secondId}`, {
    method: 'PATCH',
    body: { action: 'allot', date: '2026-10-22', time: '4:00 PM', place: 'Hostel Gate 2' },
    session: sAdmin,
  });
  check('re-allot keeps status allotted', reallot.data?.donation?.status === 'allotted');
  check('re-allot updates the date', new Date(reallot.data?.donation?.allotment?.date).getDate() === 22);
  check('re-allot resets the reminder flag', !reallot.data?.donation?.reminder?.sentAt);

  // ---- filters + CSV export ----
  const byStatus = await req('/api/admin/donations?status=received', { session: sAdmin });
  check('filter by status works', (byStatus.data?.items || []).every((d) => d.status === 'received'));
  const byType = await req('/api/admin/donations?type=monetary', { session: sAdmin });
  check('filter by type works', (byType.data?.items || []).every((d) => d.type === 'monetary'));
  const bySearch = await req(`/api/admin/donations?q=${uniq}`, { session: sAdmin });
  check('search by roll number works', (bySearch.data?.items || []).length >= 1, `got ${bySearch.data?.items?.length}`);

  const cookie = Object.entries(sAdmin.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  const csv = await fetch(`${BASE}/api/admin/export/donations?campaign=${SLUG}`, { headers: { Cookie: cookie } });
  const csvText = await csv.text();
  check('CSV export → 200', csv.status === 200);
  check('CSV has a header row', csvText.split('\n')[0].includes('VolunteerName'));
  check('CSV includes the reference', csvText.includes(ref));
  check('CSV includes volunteer credits', csvText.includes('Rohan Singh'));

  const csvGuest = await fetch(`${BASE}/api/admin/export/donations`);
  check('CSV export is not public → 401', csvGuest.status === 401, `got ${csvGuest.status}`);

  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error('\nsmoke:donations crashed —', e);
  process.exit(1);
});