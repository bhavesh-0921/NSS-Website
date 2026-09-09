# Architecture

## System shape

Single Express API + single React SPA + one MongoDB. No microservices, no queues, no extra infrastructure. Browsers talk to the SPA; the SPA talks to `/api` (Vite dev proxy, same-origin in production).

```
┌──────────────┐   /api (JSON, httpOnly cookie)   ┌───────────────┐   Mongoose   ┌──────────┐
│  React SPA   │ ───────────────────────────────▶ │  Express API  │ ───────────▶ │ MongoDB  │
│  (Vite build)│ ◀─────────────────────────────── │  :4000        │              │          │
└──────────────┘        JWT in httpOnly cookie     └───────────────┘              └──────────┘
                                                          │
                                                   Razorpay (money) / Google (identity)
```

## Backend

### Layers

- **routes/** — HTTP surface, zod validation at the boundary, authorization via middleware.
- **services/** — business logic that must stay consistent no matter which route calls it:
  - `impact.service` — the *only* code that awards points. Idempotent by design.
  - `referral.service` — influence tracking with abuse guards.
  - `payment.service` — provider abstraction (`mock` | `razorpay`).
  - `audit.service` — non-blocking audit trail writes.
  - `stats.service` — platform statistics with team-maintained verified overrides.
- **models/** — 13 Mongoose schemas; the unique indexes are load-bearing (see below).

### The invariants (why the code looks the way it does)

1. **A point can never be awarded twice.** `impact_records` has a unique index on
   `(student, actionType, sourceType, sourceId)`. Awarding is `awardImpact()` and it checks-then-inserts
   against that index, so re-verifying attendance or replaying a payment webhook is harmless.
2. **Points come from verified actions only.** There is no code path from "student claims X" to points.
   Records are created when: an admin marks attendance, a payment is confirmed (server-side signature
   check), an admin verifies a contribution, or a referral's source action is verified.
3. **Money never buys points.** Monetary and physical contributions award the *same* rule
   (`campaign_contribution`). Leaderboards aggregate points only; amounts appear solely in
   campaign reporting and admin exports.
4. **Roles live server-side.** The JWT carries only `sub` + `role` snapshot; `requireRole` re-reads the
   user from DB on every request. `ADMIN_EMAILS` promotion happens in `findOrCreateUser` on the server.
5. **State changes are auditable.** Every pipeline transition (schedule/receive/verify/reject, event
   CRUD, role changes, stat overrides) writes an `audit_logs` entry with previous + new state.
6. **Point values are configuration.** `point_rules` collection; nothing hardcodes a point value.

### The campaign engine

`campaigns` + `contributions` are generic. A campaign's `configuration` declares what it accepts
(physical / monetary / volunteer), item types, suggested amounts, pickup slots, drop-off locations,
volunteer roles — or, for event-series campaigns like GOONJ, `subEvents`. AAYANSH is the first instance
(`type: donation`, active window) and the only one seeded; PARARTH (winter clothing) and GOONJ
(event series) are created later via `POST /api/admin/campaigns` and render everywhere automatically.

Contribution pipeline (guarded in `PATCH /api/admin/contributions/:id`):

```
physical pickup:  pending → scheduled → received → verified
physical dropoff: pending → received → verified
monetary:         pending payment → paid → verified (automatic on payment confirmation)
volunteer:        pending → verified
```

### Referrals (influence points)

1. Student B registers for an event or contributes to a campaign and names A's MMMUT email.
2. A `referral` is created with status `pending`, `sourceId` = that registration/contribution.
3. Only when B's action is verified does `awardReferralsForSource()` award A influence points —
   and only if A resolves to a real account and is not B.
   Guards: self-referral rejected at input; unique index `(referred, sourceType, sourceId)` prevents
   duplicate claims; unknown referrer emails stay pending, never awarded.

### Events

`Event.status` is **derived from dates** (`computedStatus` virtual), so the directory never shows stale
"upcoming" events. Only `isCancelled` and `registrationOpen` are stored flags. Completed events may
carry an embedded `report` (summary, objectives, impact numbers, photos).

## Frontend

- **Vite + React 18 + Tailwind**, `react-router-dom` v6, `lucide-react` icons.
- Design tokens in `tailwind.config.js`: `ink` navy, orange accent, `paper` off-white, `sand` tan;
  Space Grotesk (display) / Inter (body) / Space Mono (eyebrows). This is the "modern university
  publication" visual language from the approved references.
- `src/content/site.js` is the single file of editable copy. Numbers come from the API, never from
  this file.
- Data layer: thin `fetch` wrapper (`api/client.js`) with credentials included; grouped endpoint
  modules; `useApi(fn, deps)` hook enforcing loading / error / empty / success states.
- Auth: `AuthContext` resolves `/api/auth/me` on boot; `RequireAuth` / `RequireRole` route guards
  redirect to `/login?next=…` and return to the intended page after sign-in.
- Every async UI implements the four states (loading skeleton, error with retry, empty with action,
  success). No button silently does nothing.

## Data model (collections)

`users`, `events`, `registrations`, `campaigns`, `contributions`, `impact_records`, `point_rules`,
`recognitions`, `referrals`, `reports`, `media`, `audit_logs`, `settings`.

Notable decisions:
- Event registration and campaign contribution are **separate models** (different lifecycles), but a
  campaign "registration" is unified into the contribution record itself — one form, one pipeline, no
  duplicate bookkeeping.
- `settings` holds platform-stat overrides the team maintains with verified figures (Admin → Reports).
- `media` stores URLs now; swap to object storage later without schema changes (file uploads are the
  one integration still pending — see below).

## What Phase 2+ plugs into

- **PARARTH** — create a campaign with winter-clothing configuration; everything else already works.
- **GOONJ** — add team registration / submissions / judging as new collections reusing
  auth + recognition + audit; event-series campaigns already render sub-events.
- **Social Internship** — new module (NGO + DARPAN fields, viva scheduling) reusing users, roles,
  verification services and recognitions.
- **File uploads** — add an S3/Cloudinary-backed `media` upload endpoint; the model and UI slots exist.
- **Real Razorpay webhooks** — `POST /api/contributions/:id/payment` already verifies signatures for
  checkout flow; add a webhook route for asynchronous confirmation using the same service.

## Known Phase-1 trade-offs (documented, intentional)

- Dev/demo uses `mongodb-memory-server` so the team needs zero setup; production uses Atlas via
  `MONGODB_URI`. The dev login route exists purely for testing without Google credentials and is
  hard-disabled in production (server refuses to boot with it on).
- Stock photos are bundled locally for demo; replace with real NSS photography (gallery captions in
  the seed show where each is used).
- Homepage stat overrides are seeded placeholders — **the team must replace them with verified NSS
  numbers before launch** (seed comments + Admin UI both call this out).
