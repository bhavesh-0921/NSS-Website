# NSS MMMUT Platform — Agent Context

## What this is

The official digital platform for **NSS MMMUT** (Madan Mohan Malaviya University of Technology, Gorakhpur). It replaces the fragmented Google Forms + Sheets + Drive + WhatsApp workflow with a single product: public website → event directory → Google login (open to any Google account) → student portal → verified impact points → campaign operations (AAYANSH first, then PARARTH, GOONJ, Social Internship).

## Non-negotiables

- **MERN, single Express API, single React SPA.** No microservices, no Kubernetes, no extra infrastructure.
- **Any Google account can sign up.** No passwords, no usernames. There is deliberately **no domain allowlist** — the old `ALLOWED_EMAIL_DOMAIN` switch was removed because it silently rejected every non-`@mmmut.ac.in` Google account. There are exactly **three roles**: `student`, `faculty` and `admin`. `faculty` and `student` are the *same* member tier — identical access, only the label differs — so "faculty" grants no extra powers. Only `admin` reaches the operations console. Roles are resolved **server-side only** — never trust the client. `ADMIN_EMAILS` is the single source of truth for the `admin` role: being listed promotes you on login, being removed demotes you on your next login (`npm run sync-admins` applies it to an existing DB immediately). The retired `volunteer` and `coordinator` roles are folded forward automatically (`volunteer`→`student`, `coordinator`→`faculty`); run `npm run migrate-roles` once against a live database to rewrite them in place.
- **Points come from verified actions**, never from money donated. Point values live in the `point_rules` collection — never hardcode a point value.
- **Payments** store transaction references only, never card data. Provider is pluggable (`mock` for dev, Razorpay for production).
- **Every important state change writes an audit log** (`audit_logs` collection).
- Real data over decoration: the team should replace seeded numbers/photos with verified NSS MMMUT figures. Homepage stat overrides live in the `settings` collection, editable in Admin → Reports.
- Mobile first (360px+), accessible (semantic HTML, labels, contrast), no AI-slop visuals.

## Where things live

- `server/` — Express API (`src/routes`, `src/models`, `src/services`, `src/middleware`), seed data (`src/seed/seed.js`), smoke tests (`scripts/smoke.js`).
- `client/` — Vite + React SPA (`src/pages`, `src/components`, `src/content/site.js` for editable site copy).
- `docs/` — `ARCHITECTURE.md`, `API.md`, `adr/`, `agents/`.
- Local issue tracker: `.scratch/<feature>/` (see `docs/agents/issue-tracker.md`).

## Engineering skills

### Deployment

Single Vercel project at `mmmutnss.vercel.app` (see `DEPLOY.md`). Two-project
split hosting is supported by the code (`VITE_API_URL` + `CLIENT_ORIGIN`) but
not used.

### Issue tracker

Local markdown under `.scratch/<feature>/` until the GitHub repo exists. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` at root + `docs/adr/`. See `docs/agents/domain.md`.
