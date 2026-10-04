# API Reference (Phase 1)

Base URL: `http://localhost:4000/api` — all bodies are JSON. Authentication is a **httpOnly JWT cookie** set by the auth endpoints (also accepts `Authorization: Bearer <token>`). Roles: `student`, `faculty`, `admin` — `faculty` and `student` are one member tier with identical access, and only `admin` reaches the admin endpoints.

## Auth — `/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/auth/config` | — | Public config: `{ appName, authMode, googleClientId, supabaseUrl, supabaseAnonKey, devLoginEnabled, paymentProvider }` |
| POST | `/auth/google` | — | `{ credential }` (Google ID token). Verifies the token, accepts **any** Google account (no domain allowlist), upserts the user, sets the cookie. Role comes from `ADMIN_EMAILS` server-side |
| POST | `/auth/supabase` | — | `{ accessToken }` (Supabase session). Verifies signature (HS256 secret or ES256/RS256 via JWKS) + issuer, then the same account policy as `/auth/google` |
| POST | `/auth/dev` | — | Dev-only (`ENABLE_DEV_LOGIN=true`). `{ email, name?, studentId?, branch?, year? }` |
| POST | `/auth/logout` | — | Clears cookie |
| GET | `/auth/me` | user | Current safe user |
| PATCH | `/auth/me` | user | Update own `{ name?, studentId?, branch?, year? }` |

## Public — no auth

| Method | Path | Description |
|---|---|---|
| GET | `/stats` | Platform statistics (live counts + verified overrides) |
| GET | `/impact-rules` | Configurable point rules |
| GET | `/media?featured=true&category=&limit=` | Gallery items |
| GET | `/reports` | Annual/event reports archive |
| GET | `/health` | Liveness |

## Events — `/events`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/events?status=upcoming\|ongoing\|completed\|all&category=&q=` | — | Directory (status derived from dates) |
| GET | `/events/:slug` | optional | Detail + `registeredCount` + `myRegistration` + related |
| POST | `/events/:slug/register` | user | `{ referrerEmail? }` — guards: open registration, capacity, duplicate (409), self-referral (400) |
| DELETE | `/events/:slug/register` | user | Cancel (only while event is upcoming) |

## Student — `/student` (all require auth)

| Method | Path | Description |
|---|---|---|
| GET | `/student/overview` | Dashboard payload: summary, rank, nextEvent, pending contributions, recent impact, mini leaderboard |
| GET | `/student/registrations` | My event registrations |
| GET | `/student/impact` | Summary + records + point rules |
| GET | `/student/achievements` | Recognitions + computed milestones |
| GET | `/student/contributions` | My campaign contributions |

## Campaigns — `/campaigns`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/campaigns` | — | List |
| GET | `/campaigns/:slug` | optional | Detail + public stats + `myContributions` (if authed) |
| POST | `/campaigns/:slug/contribution` | user | Create contribution. Physical: `{ itemType, quantity, deliveryMode: pickup\|dropoff, address?, preferredSlot?, dropOffLocation? }`. Monetary: `{ amount }` → returns payment order. Volunteer: `{ volunteerRole, availability? }`. Optional `referrerEmail` |
| GET | `/campaigns/:slug/my` | user | My contributions for the campaign |

## Contributions (payment) — `/contributions`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/contributions/:id/payment` | owner or staff | Confirm payment. Razorpay: `{ orderId, paymentId, signature }` (HMAC verified server-side). Mock: `{ orderId }`. On success → `paid` + auto-verified + impact points + referrals |

## Leaderboard — `/leaderboard`

| Method | Path | Description |
|---|---|---|
| GET | `/leaderboard?range=monthly\|semester\|yearly\|overall&limit=` | Entries: rank, name, branch, year, points, verified activities. **No money fields.** `me` included when authed |

## Admin — `/admin` (admin only)

| Method | Path | Description |
|---|---|---|
| GET | `/admin/overview` | Counts, upcoming events, recent audit trail |
| GET | `/admin/events` | All events + registration counts |
| POST | `/admin/events` | Create (slug auto-generated) |
| PATCH | `/admin/events/:id` | Update (open/close registration, edit content…) |
| DELETE | `/admin/events/:id` | Delete, or soft-cancel if registrations exist |
| GET | `/admin/events/:id/registrations` | Participant list |
| PATCH | `/admin/registrations/:id` | `{ attendanceStatus?, verify? }` — verify awards points + referrals |
| POST | `/admin/events/:id/verify-attendance` | `{ presentEmails: [] }` bulk verify |
| GET | `/admin/campaigns` | All campaigns |
| POST | `/admin/campaigns` | Create campaign (PARARTH etc.) with `configuration` |
| GET | `/admin/campaigns/:slug/overview` | Stats + collection queue + scheduled + volunteers |
| GET | `/admin/contributions?campaign=&type=&verification=&collection=&q=` | Filtered list |
| PATCH | `/admin/contributions/:id` | `{ action: schedule\|receive\|verify\|reject, slot?, collector?, note? }` — state machine, audited, awards points |
| GET | `/admin/students?q=` | Students with points/activities |
| PATCH | `/admin/students/:id/role` * | Change role (audited, cannot demote self) |
| GET | `/admin/impact-records?actionType=&q=` | Point ledger |
| GET/POST | `/admin/recognitions` | List / award `{ email, type, title, description }` |
| GET | `/admin/audit-logs?limit=` | Audit trail |
| GET/PATCH | `/admin/stats` * | Platform-stat overrides (`null` clears) |
| GET | `/admin/export/students\|registrations\|contributions\|impact-records` | CSV download (`?campaign=` filters contributions) |

## Error format

```json
{ "message": "Human-readable reason", "details": { /* zod flatten, when validation fails */ } }
```

Status codes: 400 validation/state, 401 unauthenticated, 403 wrong role/ownership, 404, 409 duplicate/capacity.
