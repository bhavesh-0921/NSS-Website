/**
 * End-to-end smoke tests against a RUNNING server.
 * Usage:  npm run smoke        (from /server, with the API on :4000)
 *
 * Self-sufficient: the seed ships no demo data, so the suite creates the
 * campaign + event it needs (as the admin) before exercising them.
 *
 * Covers the Phase-1 journeys: admin event creation, student login → event
 * registration → attendance verification → impact points → referrals →
 * leaderboard, the full AAYANSH physical / monetary / volunteer workflows,
 * and the security guards (open sign-up policy, duplicate registration,
 * self-referral, unauthorized access).
 */
const BASE = process.env.SMOKE_BASE || 'http://localhost:4000';

// The email the suite expects to be an admin — must match ADMIN_EMAILS on the
// server under test (overridable with SMOKE_ADMIN_EMAIL).
const ADMIN_EMAIL = (process.env.SMOKE_ADMIN_EMAIL || '2025021122@mmmut.ac.in').toLowerCase();

let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} — ${name}${cond || !extra ? '' : ` :: ${extra}`}`);
  if (!cond) failures += 1;
}

class Session {
  constructor() { this.cookies = {}; }
  cookieHeader() {
    return Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  }
  async req(path, { method = 'GET', body } = {}) {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(this.cookieHeader() ? { Cookie: this.cookieHeader() } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie ? res.headers.getSetCookie() : []) {
      const [pair] = c.split(';');
      const eq = pair.indexOf('=');
      this.cookies[pair.slice(0, eq).trim()] = pair.slice(eq + 1);
    }
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  }
}

const unique = Date.now();
const s1 = new Session(); // student 1 (referrer)
const s2 = new Session(); // student 2 (referred)
const s3 = new Session(); // student 3 (aayansh)
const sAdmin = new Session();
const sGuest = new Session(); // non-MMMUT account (open sign-up policy)

async function main() {
  console.log(`\n— smoke against ${BASE} —\n`);

  // ---- public & config ----
  const cfg = await s1.req('/api/auth/config');
  check('GET /api/auth/config → 200', cfg.status === 200);
  check('dev login is enabled in dev', cfg.data?.devLoginEnabled === true);

  const health = await s1.req('/api/health');
  check('GET /api/health → 200', health.status === 200);

  const stats = await s1.req('/api/stats');
  check('GET /api/stats → 200 with numbers', stats.status === 200 && typeof stats.data?.stats?.studentsEngaged === 'number');

  const campaigns = await s1.req('/api/campaigns');
  const hasAayansh = Boolean(campaigns.status === 200 && campaigns.data?.items?.some((c) => c.slug === 'aayansh'));
  check('GET /api/campaigns → 200 with a list', campaigns.status === 200 && Array.isArray(campaigns.data?.items));

  // ---- sign-in policy (open sign-up) ----
  // ANY Google account must be able to sign up — there is no domain allowlist.
  // A plain @gmail.com account is the exact case the portal is opened for — it
  // creates a student profile on first login and never a privileged role.
  const openSignup = await sGuest.req('/api/auth/dev', { method: 'POST', body: { email: 'outsider@gmail.com', name: 'Outsider' } });
  check(
    'any Google account can sign up (non-MMMUT email accepted → 200)',
    openSignup.status === 200 && openSignup.data?.user?.email === 'outsider@gmail.com',
    JSON.stringify(openSignup.data)
  );
  check('non-MMMUT account gets the student role', openSignup.data?.user?.role === 'student');
  const guestMe = await sGuest.req('/api/auth/me');
  check('non-MMMUT session is usable (GET /api/auth/me → 200)', guestMe.status === 200);
  const guestAdmin = await sGuest.req('/api/admin/overview');
  check('non-MMMUT account cannot reach admin (403)', guestAdmin.status === 403);

  const anonStudent = await s1.req('/api/student/impact');
  check('anonymous student route → 401', anonStudent.status === 401);

  const anonAdmin = await s1.req('/api/admin/overview');
  check('anonymous admin route → 401', anonAdmin.status === 401);

  // ---- student 1 ----
  const login1 = await s1.req('/api/auth/dev', { method: 'POST', body: { email: `smoke1@mmmut.ac.in`, name: 'Smoke One', studentId: '99' + unique % 10000000, branch: 'CSE', year: '2nd Year' } });
  check('student dev login → 200', login1.status === 200, JSON.stringify(login1.data));
  const me1 = await s1.req('/api/auth/me');
  check('GET /api/auth/me returns the user', me1.status === 200 && me1.data?.user?.email === 'smoke1@mmmut.ac.in');

  const s1Admin = await s1.req('/api/admin/overview');
  check('student blocked from admin (403)', s1Admin.status === 403);

  // ---- admin creates the event the students will register for ----
  const adminLogin = await sAdmin.req('/api/auth/dev', { method: 'POST', body: { email: ADMIN_EMAIL, name: 'NSS Admin' } });
  check(`admin dev login → 200 (${ADMIN_EMAIL})`, adminLogin.status === 200, JSON.stringify(adminLogin.data));
  check('ADMIN_EMAILS email gets the admin role', adminLogin.data?.user?.role === 'admin');

  // ---- the campaign the AAYANSH flows need ----
  // The seed intentionally ships no demo data, so provision the campaign here
  // when the database is empty. Idempotent: an existing AAYANSH is untouched.
  if (!hasAayansh) {
    const now = Date.now();
    const made = await sAdmin.req('/api/admin/campaigns', {
      method: 'POST',
      body: {
        name: 'AAYANSH Smoke Campaign',
        slug: 'aayansh',
        tagline: 'Provisioned by the smoke suite',
        description: 'Created automatically so the contribution pipelines can be verified end to end.',
        cause: 'Smoke-test data — safe to delete.',
        startDate: new Date(now - 86400000).toISOString(),
        endDate: new Date(now + 30 * 86400000).toISOString(),
        type: 'donation',
        configuration: {
          acceptsPhysical: true,
          acceptsMonetary: true,
          acceptsVolunteer: true,
          itemTypes: ['Stationery Kits', 'Story Books', 'Blankets'],
          suggestedAmounts: [251, 501, 1001],
          minAmount: 10,
          maxAmount: 100000,
          pickupSlots: ['any', 'morning', 'evening'],
          volunteerRoles: ['Sorting & Packing', 'Collection Desk'],
        },
      },
    });
    check('smoke provisioned the AAYANSH campaign', made.status === 201 && made.data?.campaign?.slug === 'aayansh', JSON.stringify(made.data));
  } else {
    check('AAYANSH campaign already present (not touched)', true);
  }

  const start = new Date(Date.now() + 2 * 86400000);
  const end = new Date(Date.now() + 2 * 86400000 + 4 * 3600000);
  const created = await sAdmin.req('/api/admin/events', {
    method: 'POST',
    body: {
      title: `Smoke Verification Camp ${unique % 100000}`,
      description: 'Event created by the smoke suite to exercise the registration flow.',
      category: 'Health',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      registrationOpen: true,
    },
  });
  check('admin can create an event', created.status === 201 && Boolean(created.data?.event?.slug), JSON.stringify(created.data));
  const evSlug = created.data?.event?.slug;

  // ---- student 2 registers with referral ----
  const login2 = await s2.req('/api/auth/dev', { method: 'POST', body: { email: `smoke2@mmmut.ac.in`, name: 'Smoke Two', branch: 'ECE', year: '1st Year' } });
  check('student 2 dev login → 200', login2.status === 200);

  const closed = await s2.req(`/api/events/${evSlug}/register`, { method: 'DELETE' });
  check('cancelling a registration you do not have → 404', closed.status === 404);

  const selfRef = await s2.req(`/api/events/${evSlug}/register`, { method: 'POST', body: { referrerEmail: 'smoke2@mmmut.ac.in' } });
  check('self-referral rejected (400)', selfRef.status === 400);

  const reg = await s2.req(`/api/events/${evSlug}/register`, { method: 'POST', body: { referrerEmail: 'smoke1@mmmut.ac.in' } });
  check('student 2 registers with referral', reg.status === 200 || reg.status === 201, JSON.stringify(reg.data));

  const dup = await s2.req(`/api/events/${evSlug}/register`, { method: 'POST', body: {} });
  check('duplicate registration rejected (409)', dup.status === 409);

  // ---- admin verifies student 2 ----
  const evDetail = await sAdmin.req(`/api/events/${evSlug}`);
  const evId = evDetail.data?.event?._id;
  const evRegs = await sAdmin.req(`/api/admin/events/${evId}/registrations`);
  check('admin can list event registrations', evRegs.status === 200 && evRegs.data?.items?.length >= 1);
  const reg2 = evRegs.data?.items?.find((r) => r.student?.email === 'smoke2@mmmut.ac.in');
  check('student 2 registration found', Boolean(reg2));

  const verify = await sAdmin.req(`/api/admin/registrations/${reg2?._id}`, { method: 'PATCH', body: { verify: true } });
  check('admin verifies attendance', verify.status === 200 && verify.data?.registration?.verifiedAt, JSON.stringify(verify.data));

  // student 1 should now have influence points
  const impact1 = await s1.req('/api/student/impact');
  check('referrer got influence points', impact1.data?.summary?.influenceActions >= 1, JSON.stringify(impact1.data?.summary));

  const lb = await s1.req('/api/leaderboard?range=overall');
  check('leaderboard has entries without money fields', lb.status === 200 && lb.data?.entries?.length >= 1 && !('amount' in (lb.data.entries[0] || {})));

  // ---- AAYANSH: physical pickup → schedule → receive → verify ----
  const aay = await s3.req('/api/auth/dev', { method: 'POST', body: { email: `smoke3@mmmut.ac.in`, name: 'Smoke Three', branch: 'ME', year: '3rd Year' } });
  check('student 3 login → 200', aay.status === 200);

  const badType = await s3.req('/api/campaigns/aayansh/contribution', { method: 'POST', body: { type: 'physical', itemType: 'Not A Real Item', deliveryMode: 'pickup', address: 'x' } });
  check('invalid item type rejected (400)', badType.status === 400);

  const physical = await s3.req('/api/campaigns/aayansh/contribution', {
    method: 'POST',
    body: { type: 'physical', itemType: 'Stationery Kits', quantity: 3, deliveryMode: 'pickup', address: 'Hostel-9, MMMUT', preferredSlot: 'any', referrerEmail: 'smoke1@mmmut.ac.in' },
  });
  check('physical contribution created', physical.status === 201, JSON.stringify(physical.data));
  const physId = physical.data?.contribution?._id;

  const earlyVerify = await sAdmin.req(`/api/admin/contributions/${physId}`, { method: 'PATCH', body: { action: 'verify' } });
  check('verify before receive rejected (400)', earlyVerify.status === 400);

  const sched = await sAdmin.req(`/api/admin/contributions/${physId}`, { method: 'PATCH', body: { action: 'schedule', slot: 'Sat 5–7 PM', collector: 'Rohan' } });
  check('pickup scheduled', sched.status === 200 && sched.data?.contribution?.collectionStatus === 'scheduled', JSON.stringify(sched.data));

  const receive = await sAdmin.req(`/api/admin/contributions/${physId}`, { method: 'PATCH', body: { action: 'receive' } });
  check('items marked received', receive.status === 200 && receive.data?.contribution?.collectionStatus === 'received');

  const ver = await sAdmin.req(`/api/admin/contributions/${physId}`, { method: 'PATCH', body: { action: 'verify' } });
  check('contribution verified', ver.status === 200 && ver.data?.contribution?.verificationStatus === 'verified', JSON.stringify(ver.data));

  const impact3 = await s3.req('/api/student/impact');
  check('student 3 earned campaign points', impact3.data?.summary?.campaigns >= 1, JSON.stringify(impact3.data?.summary));
  const impact1b = await s1.req('/api/student/impact');
  check('referrer earned campaign influence points', impact1b.data?.summary?.influenceActions >= 2, JSON.stringify(impact1b.data?.summary));

  // ---- AAYANSH: monetary (mock payment auto-verifies) ----
  const monetary = await s3.req('/api/campaigns/aayansh/contribution', { method: 'POST', body: { type: 'monetary', amount: 251 } });
  check('monetary contribution + mock order created', monetary.status === 201 && Boolean(monetary.data?.payment?.orderId), JSON.stringify(monetary.data));
  const monId = monetary.data?.contribution?._id;
  const pay = await s3.req(`/api/contributions/${monId}/payment`, { method: 'POST', body: { orderId: monetary.data.payment.orderId } });
  check('mock payment confirmed + auto-verified', pay.status === 200 && pay.data?.contribution?.paymentStatus === 'paid' && pay.data?.contribution?.verificationStatus === 'verified', JSON.stringify(pay.data));

  const wrongOwner = await s1.req(`/api/contributions/${monId}/payment`, { method: 'POST', body: {} });
  check('non-owner cannot confirm someone else\'s payment (403)', wrongOwner.status === 403);
  const ownerAgain = await s3.req(`/api/contributions/${monId}/payment`, { method: 'POST', body: {} });
  check('owner re-confirm is idempotent (alreadyPaid)', ownerAgain.status === 200 && ownerAgain.data?.alreadyPaid === true);

  // ---- AAYANSH: volunteer ----
  const volunteer = await s3.req('/api/campaigns/aayansh/contribution', { method: 'POST', body: { type: 'volunteer', volunteerRole: 'Sorting & Packing', availability: 'evenings' } });
  check('volunteer contribution created', volunteer.status === 201);
  const volVerify = await sAdmin.req(`/api/admin/contributions/${volunteer.data?.contribution?._id}`, { method: 'PATCH', body: { action: 'verify' } });
  check('volunteer verified directly', volVerify.status === 200 && volVerify.data?.contribution?.verificationStatus === 'verified');

  // ---- admin dashboard surfaces ----
  const overview = await sAdmin.req('/api/admin/overview');
  check('admin overview → 200 with counts', overview.status === 200 && typeof overview.data?.counts?.pendingVerification === 'number');
  const aayOverview = await sAdmin.req('/api/admin/campaigns/aayansh/overview');
  check('aayansh overview → 200 with queue', aayOverview.status === 200 && Array.isArray(aayOverview.data?.collectionQueue));
  const contribs = await sAdmin.req('/api/admin/contributions?campaign=aayansh');
  check('admin contributions list → 200', contribs.status === 200 && contribs.data?.items?.length >= 3);

  // ---- exports ----
  const csvRes = await fetch(`${BASE}/api/admin/export/contributions?campaign=aayansh`, { headers: { Cookie: sAdmin.cookieHeader() } });
  const csvText = await csvRes.text();
  check('CSV export works', csvRes.status === 200 && csvText.includes('StudentName') && csvText.includes('smoke3'));

  // ---- recognitions ----
  const rec = await sAdmin.req('/api/admin/recognitions', { method: 'POST', body: { email: 'smoke3@mmmut.ac.in', type: 'title', title: 'Smoke Test Star', description: 'end-to-end' } });
  check('recognition awarded', rec.status === 201);
  const ach = await s3.req('/api/student/achievements');
  check('student sees recognition', ach.status === 200 && ach.data?.recognitions?.some((r) => r.title === 'Smoke Test Star'));

  // ---- profile update ----
  const prof = await s3.req('/api/auth/me', { method: 'PATCH', body: { studentId: '998877', branch: 'Mechanical Engineering', year: '3rd Year' } });
  check('profile update works', prof.status === 200 && prof.data?.user?.studentId === '998877');

  console.log(`\n— ${failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'} —\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error('smoke crashed:', e);
  process.exit(1);
});
