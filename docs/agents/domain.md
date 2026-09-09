# Domain Docs

**Layout:** single-context — one `CONTEXT.md` at the repo root plus ADRs in `docs/adr/`.

## Consumer rules

- Read `CONTEXT.md` before making changes that touch product behavior, data models, or user journeys.
- Check `docs/adr/` for existing architecture decision records before proposing a new approach; if you reverse one, write a new ADR instead of editing the old one.
- When a decision materially changes how the platform fits together (auth, payments, campaign engine, point rules), record it as `docs/adr/NNNN-<slug>.md`.
