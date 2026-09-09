# ADR-0001: In-memory MongoDB for dev, env-gated dev login, mock payments

Date: 2026-09-04 · Status: Accepted

## Context

The team has mixed experience and no shared infrastructure. Requiring every contributor to install
MongoDB, create Google OAuth credentials and a payment gateway account before running the app would
block contribution and make demos fragile.

## Decision

1. **`USE_MEMORY_DB=true` (default in dev)** — the API hosts an in-memory MongoDB
   (`mongodb-memory-server`) on a pinned port (27017) so `npm run seed`, `npm run smoke` and the API
   share one instance. Auto-seeds demo content when empty. Production requires `MONGODB_URI`
   (Atlas/local mongod) — the server refuses to boot in production without it.
2. **`ENABLE_DEV_LOGIN`** — a dev-only `/api/auth/dev` route issues the same JWT as Google sign-in so
   every flow is testable without OAuth credentials. It enforces the same `@mmmut.ac.in` rule and
   admin promotion (`ADMIN_EMAILS`). The server **refuses to start** in production with it enabled.
3. **`PAYMENT_PROVIDER=mock`** — simulated gateway producing the same order/paid/auto-verify flow as
   Razorpay, clearly labeled TEST MODE in the UI. Real Razorpay activates by setting keys; signature
   verification is already implemented server-side.

## Consequences

- Zero-setup onboarding and reliable demos; the cost is that the in-memory DB resets on restart
  (documented in the README and logged at boot).
- Dev login must never leak to production — enforced by a boot-time check, not by convention.
- Swap all three to real services by env vars only; no code changes.
