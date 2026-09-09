# Replace seeded demo data with verified NSS content

labels: ready-for-agent

## Context

Phase 1 ships with realistic demo content so every screen is populated. Before real students use the
platform, the NSS core team must replace it with verified facts.

## Checklist

- [ ] Platform statistics (homepage numbers): Admin → Reports & Exports → Platform statistics — enter verified figures (currently seeded placeholders: 520 volunteers / 34 events / 14,500 reached / 1,200 contributions)
- [ ] Annual report entries (years, summaries, stats) — `server/src/seed/seed.js` → reports section; upload real PDFs and set `pdfUrl`
- [ ] Magazine/publication section copy — `client/src/content/site.js` → `publication`
- [ ] Contact details + social links — `client/src/content/site.js` → `contact`, `socials`
- [ ] Hero slides & about text — `client/src/content/site.js` (keep structure, swap photos with real NSS photography in `client/public/images/`)
- [ ] Demo users (bhavesh@, ishita@ …) exist only in the seed — real accounts appear automatically on first MMMUT Google login
- [ ] AAYANSH campaign copy, item types, pickup slots, drop-off locations — campaign `configuration` (Admin can create/edit via API; landing page renders from it)

## Guardrail

Never invent statistics. If a number cannot be verified by the core team, show the live platform count instead (leave the override empty).
