# NSS MMMUT — Digital Platform

The official digital platform for **NSS MMMUT** (Madan Mohan Malaviya University of Technology, Gorakhpur). It replaces the fragmented Google Forms + Sheets + Drive + WhatsApp workflow with one product:

> discover events → register with your MMMUT account → participate → get verified → earn impact points → build a service record

**Phase 1 (this repository):** public website + event directory + MMMUT Google auth + student portal + verified impact/recognition system + the complete AAYANSH campaign workflow + the admin operations console that runs it. The campaign engine is generic — PARARTH and GOONJ are seeded instances of the same system, and the Social Internship module slots in later without a rebuild.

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

On first boot the API starts an **in-memory MongoDB** (dev only) and auto-seeds it with realistic demo data: **AAYANSH 2026 as the single live campaign** (with contributions in every pipeline state), 12 users, impact records, referrals and recognitions. The event directory is intentionally empty — events created in the admin console appear there.

> The in-memory DB resets when the server restarts. For real development, set `USE_MEMORY_DB=false` and point `MONGODB_URI` at a local `mongod` or MongoDB Atlas in `server/.env`.

### Demo accounts (dev login on `/login`)

| Email | Role |
|---|---|
| `nss.admin@mmmut.ac.in` | **admin** (full operations console) |
| `ananya@mmmut.ac.in` | coordinator |
| `bhavesh@mmmut.ac.in` … etc | students (see `server/src/seed/seed.js`) |

Dev login only exists while `ENABLE_DEV_LOGIN=true` (dev default). In production the server **refuses to start** with it enabled — sign-in is Google-only.

### Verify everything works

```bash
# with the API running:
cd server && npm run smoke
```

This runs 46 end-to-end checks: auth guards, event registration with referral rules, the full AAYANSH physical pickup → receive → verify pipeline, mock payment auto-verification, impact points, leaderboard, CSV exports and recognitions.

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
| server | `npm run dev` / `start` | nodemon / plain node |
| client | `npm run dev` / `build` / `preview` | Vite |

---

## Environment (`server/.env`, see `.env.example`)

| Variable | Purpose |
|---|---|
| `USE_MEMORY_DB` | `true` = zero-setup in-memory Mongo (dev only) |
| `MONGODB_URI` | local/Atlas connection string when `USE_MEMORY_DB=false` |
| `JWT_SECRET` | **set a long random value in production** |
| `ALLOWED_EMAIL_DOMAIN` | only `@mmmut.ac.in` accounts authenticate |
| `ADMIN_EMAILS` | comma-separated emails promoted to admin on login |
| `GOOGLE_CLIENT_ID` | enables real Google Sign-In (see below) |
| `ENABLE_DEV_LOGIN` | dev-only login route; **must be `false` in production** |
| `PAYMENT_PROVIDER` | `mock` (dev) or `razorpay` |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | real payments |

## Google OAuth setup (production sign-in)

1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth 2.0 Client ID** (Web application).
2. Authorized JavaScript origin: `https://your-domain` (and `http://localhost:5173` for dev).
3. Put the client ID in `server/.env` as `GOOGLE_CLIENT_ID` and restart. The login page automatically renders the official Google button; the server verifies each ID token against it and enforces the `@mmmut.ac.in` domain.

## Payments (Razorpay)

Set `PAYMENT_PROVIDER=razorpay` + key/secret. Monetary contributions create a Razorpay order; checkout opens client-side; the server verifies the `order_id|payment_id` HMAC signature before marking anything paid. The `mock` provider (default in dev) simulates the same flow and is clearly labeled TEST MODE in the UI. Card data is never stored — only order ids, transaction references and status.

## Deployment (student-team simple)

One Express API + one static SPA. Recommended: Render/Railway for the API (Node service, `npm start` in `server/`, set env vars, MongoDB Atlas) and Vercel/Netlify/Cloudflare Pages for `client/dist` with `/api` proxied or `CLIENT_ORIGIN` + API URL configured. No microservices, no containers required.

---

## Repository layout

```
server/                 Express API
  src/config/           env + db connection (memory/Atlas switch)
  src/models/           13 Mongoose models (users, events, campaigns, contributions, impact…)
  src/services/         impact points, referrals, payments, audit, stats
  src/routes/           auth, public, events, student, campaigns, contributions, leaderboard, admin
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
