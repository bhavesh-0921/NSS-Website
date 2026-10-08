# NSS MMMUT — Digital Platform

The official digital platform for **NSS MMMUT** (Madan Mohan Malaviya University of Technology, Gorakhpur). It replaces the fragmented Google Forms + Sheets + Drive + WhatsApp workflow with one product:

> discover events → register with your Google account → participate → get verified → keep a service record

**Phase 1 (this repository):** public website + event directory + Google auth (any Google account can sign up) + student portal + the complete AAYANSH'26 donation drive + the admin operations console that runs it. Campaigns are data, so PARARTH and GOONJ reuse the same engine, and the Social Internship module slots in later without a rebuild.

> **The points, leaderboard and achievement system has been retired.** There is no score, no rank and no recognition ledger anywhere in the platform. A student's service record shows *what they took part in* (events registered, events attended, campaigns joined) — never a number, and never a ranking against peers. Attendance verification still records participation; it just awards nothing.

---

## Quick start (2 minutes)

Requirements: **Node 18+** (Node 22 tested). No database installation needed for development.

```bash
# 1. install everything (root + server + client)
npm run install:all

# 2. run both API and web app
npm run dev
```

- Web app → http://localhost:5173
- API → http://localhost:4000 (health check at `/api/health`)

On first boot the API starts an **in-memory MongoDB** (dev only). The database starts **empty** — there is no demo content. The one exception is `npm run seed:aayansh`, which creates the AAYANSH'26 donation event; every other event is created by the team in the admin console.

> The in-memory DB resets when the server restarts. For real development, set `USE_MEMORY_DB=false` and point `MONGODB_URI` at a local `mongod` or MongoDB Atlas in `server/.env`.

### Demo accounts (dev login on `/login`)

The seed creates **no demo users** — the dev login form creates whatever account you type. The role comes from the server-side `ADMIN_EMAILS` allowlist, so in dev only that email lands in the operations console:

| Email | Role |
|---|---|
| `2025021122@mmmut.ac.in` | **admin** (full operations console) |
| anything else | student |

Dev login only exists while `ENABLE_DEV_LOGIN=true` (dev default). In production the server **refuses to start** with it enabled — sign-in is Google-only.

### Verify everything works

```bash
# with the API running:
cd server && npm run smoke            # the core platform journeys
cd server && npm run smoke:donations  # the AAYANSH'26 donation pipeline
```

`npm run smoke` runs end-to-end checks on: the open sign-up policy, auth guards, event registration, attendance verification, the physical pickup → receive → verify pipeline, mock payment auto-verification, CSV exports, and that every retired points/leaderboard endpoint now returns 404.

`npm run smoke:donations` runs 92 checks over the donation drive: sign-in required, field validation, the mandatory item photo, the two-factor pledge lookup, the admin allot → WhatsApp reminder → received pipeline, the rule that items cannot be received before a slot exists, mock-gateway payments, permissions, filters and the CSV export. It needs the AAYANSH event to exist:

```bash
cd server && npm run seed:aayansh   # idempotent — safe to re-run
```

Both suites provision their own data and are safe to run repeatedly.

---

## AAYANSH'26 — the donation drive

A **monetary + stationery** donation drive for a donation-enabled event. It is
deliberately separate from the older Campaign/Contribution engine: that one
requires a verified student profile, while this one lets any **signed-in**
student pledge straight from their own account — identity comes from the login,
so a pledge can never be filed in someone else's name.

### Routes

| Route | Who | What |
|---|---|---|
| `/events/aayansh-26` | public | event page with the donation block |
| `/events/aayansh-26/donate` | **signed-in** | the pledge form (details prefilled from your account) |
| `/events/aayansh-26/donate/status` | public | track a pledge (reference + mobile) |
| `/events/aayansh-26/donate/receipt` | public | download/print a receipt for a pledge |
| `/admin/donations` | admin | the pledge desk — allot, remind, approve, export |
| `/admin/events` → edit event | admin | donation settings, or tick "accepts donations" |

### Two kinds of event

An event is either a **regular event** or a **donation drive**, and the kind is
decided entirely by one field: `donation.enabled` (Admin → Events → edit).

| | Regular event | Donation drive |
|---|---|---|
| How you take part | register online, show your ID on the day | sign in, then donate — no registration |
| Registration button | shown (toggleable per event) | **hidden entirely** |
| `POST /events/:slug/register` | works | **rejected server-side (400)** |
| Pledges | — | money and/or stationery items (signed-in donors only) |

Per-event registration is also toggleable on its own: the creation form has a
"Show registration button" switch, and the register API refuses sign-ups when
it is off — so once an event's date and time are fixed (or it simply needs no
sign-ups), the button goes away without deleting anything. Donation drives hide
it automatically.

The registration block is enforced on the **server**, not just hidden in the
UI, so a donation event cannot be registered for even by calling the API
directly. Both suites check this.

### The two donation types

- **Money** — any amount between the configured min and max. Only signed-in
  students can pledge; the donation is tied to their account. Creates a gateway
  order; the signature is verified server-side before the pledge is marked paid.
  Payment confirmation is idempotent, so a double-tap cannot double-count.
- **Stationery** — free text (what was pledged), an optional item count, and
  exactly **one** photo of the items (required — it is compressed in the browser
  to a few hundred KB before upload, and the server rejects anything over 1 MB).
  No payment. The pledge waits for admin review.

### The pipeline

```
pledge submitted
   → admin allots date + time + place
   → admin sends the WhatsApp reminder (wa.me link, logged)
   → student hands the items over
   → admin marks received          (donation counted)
```

Reject is available at any point before "received", with a reason the donor can
read. Items **cannot** be marked received before a slot exists. Re-allocating a
slot clears the reminder flag, because the donor has to be told again.

### The receipt

`/events/:slug/donate/receipt` gives the donor a printable receipt for their
pledge, reachable from the confirmation screen and from their status page.

It is a print-optimised page rather than a generated PDF file: the button opens
the browser's print dialog, where "Save as PDF" produces a real PDF. That keeps
a PDF library out of the bundle, keeps the file crisp at any size, and works on
every phone and laptop without a plugin. A print stylesheet strips the site
header, nav and buttons so the document comes out clean on a single page.

The receipt carries the reference, the donor's details, the amount or the items
pledged, the payment date, the credited volunteer and the event — so it doubles
as the donor's own record of the pledge. It is guarded by the same
reference + mobile two-factor check as the status page.

### The volunteer credit

Optional, and all-or-nothing: name / branch / roll number / mobile. Captured as
plain text, not a User reference — the volunteer may never have a portal
account. It is written into the CSV export so the cell can thank everyone who took part.

### WhatsApp

The platform does **not** send messages. After a slot is allotted the API returns
a ready-to-send `https://wa.me/...` link with the date, time, place and
reference already written into the body; the admin taps it, WhatsApp opens on the
cell's own number, and "Mark reminder sent" records it so nobody sends the same
reminder twice. To move to true automation later, `server/src/services/whatsapp.service.js`
is the only file to change.

### Privacy

A pledge is looked up by **reference + mobile** (two factors), so a guessed
reference cannot expose someone else's details. The public payload
(`toPublicJSON`) deliberately omits payment references, internal admin notes and
reject reasons for pledges that are still in progress.

### Enabling it on another event

In **Admin → Events → edit**, tick "This event accepts donations" and set the
headline, amounts, collection places and time windows. Nothing else is needed —
`server/scripts/seed-aayansh.js` just does that once for AAYANSH.

### Testing

```bash
cd server && npm run seed:aayansh
cd server && npm run smoke:donations    # 92 checks
```

---

## The homepage

The design language is official NSS branding: deep indigo `#342d6f` and signal orange `#d24b25` carry the identity, with mauve `#666286`, lavender `#BAABC5` and paper `#FAF9FA` as light support. Type is **Bricolage Grotesque** for display, **Instrument Sans** for body and **IBM Plex Mono** for labels — squared corners, hairline rules, no gradients or glass. Photography plays a slow Ken Burns zoom-out on the hero. Sections: split hero (indigo panel + photo) → who we are (with the motto as a pull-quote) → impact numerals on a deep-indigo band → AAYANSH flagship section with the three participation methods → gallery → get involved.

**All copy the team may want to edit lives in one file:** [`client/src/content/site.js`](client/src/content/site.js). Statistics come from the database — edit them in **Admin → Reports & Exports → Platform statistics** (replace seeded placeholders with NSS-verified numbers before launch).

---

## Scripts

| Where | Command | What it does |
|---|---|---|
| root | `npm run dev` | API + web app together |
| root | `npm run build` | production build of the client |
| root | `npm run seed` | reseed the database (`--fresh`) |
| root | `npm run smoke` | end-to-end test suite (needs running API) |
| server | `npm run sync-admins` | make `ADMIN_EMAILS` the admin source of truth in an existing DB (promote/demote) |
| server | `npm run dev` / `start` | nodemon / plain node |
| client | `npm run dev` / `build` / `preview` | Vite |

---

## Environment (`server/.env`, see `.env.example`)

| Variable | Purpose |
|---|---|
| `USE_MEMORY_DB` | `true` = zero-setup in-memory Mongo (dev only) |
| `MONGODB_URI` | local/Atlas connection string when `USE_MEMORY_DB=false` |
| `JWT_SECRET` | **set a long random value in production** |
| `ADMIN_EMAILS` | comma-separated emails that get the **admin** role. Removing an email demotes that account on its next login — and `npm run sync-admins` applies it to an existing DB right away |
| `GOOGLE_CLIENT_ID` | enables real Google Sign-In (see below) |
| `ENABLE_DEV_LOGIN` | dev-only login route; **must be `false` in production** |
| `PAYMENT_PROVIDER` | `mock` (dev) or `razorpay` |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | real payments |

## Google OAuth setup (production sign-in)

1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth 2.0 Client ID** (Web application).
2. Authorized JavaScript origin: `https://your-domain` (and `http://localhost:5173` for dev).
3. Put the client ID in `server/.env` as `GOOGLE_CLIENT_ID` and restart. The login page automatically renders the official Google button; the server verifies each ID token against it and creates the profile on first login.
4. **Any Google account can sign up** — there is no domain allowlist in the code (the old `ALLOWED_EMAIL_DOMAIN` switch is gone; if a hosting dashboard still defines it, the server logs `IGNORING legacy ALLOWED_EMAIL_DOMAIN=...` and carries on). Two Google-side settings can still block outside accounts, so check them if a `@gmail.com` user is refused:
   - Google Cloud Console → **OAuth consent screen → User type = External** (an "Internal" consent screen only admits accounts from the MMMUT Workspace organisation).
   - While the app is **unpublished / in "Testing"**, only the listed **test users** can sign in — publish it (or add the testers).
   The server prints `sign-in is open: any Google account can sign up` on boot along with the admin allowlist it loaded.
5. **Admins come only from `ADMIN_EMAILS`.** With `ADMIN_EMAILS=2025021122@mmmut.ac.in`, that account is the only admin; everyone else signs in as a student, and a former admin is demoted automatically on their next login. To enforce it on an existing database immediately:
   ```bash
   cd server && npm run sync-admins                       # uses ADMIN_EMAILS from .env
   cd server && npm run sync-admins -- other@mmmut.ac.in  # or an explicit list
   ```

## Payments (Razorpay)

Set `PAYMENT_PROVIDER=razorpay` + key/secret. Monetary contributions create a Razorpay order; checkout opens client-side; the server verifies the `order_id|payment_id` HMAC signature before marking anything paid. The `mock` provider (default in dev) simulates the same flow and is clearly labeled TEST MODE in the UI. Card data is never stored — only order ids, transaction references and status.

## Deployment

**Live:** https://mmmutnss.vercel.app — one Vercel project (repo root) serving
the SPA at `/` and the Express API at `/api/*` (`api/index.js`). Full checklist:
**`DEPLOY.md`**. Legacy two-project layout (`sample-ui` / `sample-api`) is
retired; `CLIENT_ORIGIN` still exists for split-host setups.

## Repository layout

```
server/                 Express API
  src/config/           env + db connection (memory/Atlas switch)
  src/models/           13 Mongoose models (users, events, campaigns, contributions, impact…)
  src/services/         whatsapp, payments, audit, stats
  src/routes/           auth, public, events, student, donations, campaigns, contributions, admin
  src/seed/seed.js      demo content — replace with real data before launch
  scripts/smoke.js      46-check end-to-end suite
client/                 React SPA (Vite + Tailwind)
  src/content/site.js   ← editable site copy (hero slides, about, publication…)
  src/pages/            home, events, campaigns, student portal, admin console
  src/components/       design system + sections
docs/                   ARCHITECTURE.md, API.md, adr/
```

## Team workflow

- Branch from `main`: `feature/homepage`, `feature/auth`, `feature/aayansh`… small PRs, code review, no direct pushes to `main`.
- Secrets live in `.env` files (gitignored) — never commit them.
- Every AI-generated change must be understood, reviewed and tested by a human before merge (see CONTEXT.md).

## What is deliberately NOT built yet

Social Internship (80-hour + viva workflow), GOONJ team/judging features, AI anything, chat, notifications infrastructure. The architecture reserves space for them: campaigns are data, events support multi-stage via tags, and the auth/points/verification services are reusable. See `docs/ARCHITECTURE.md`.
