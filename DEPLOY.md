# Deploying to https://mmmutnss.vercel.app

The site and the API ship as **one Vercel project** (repo root): the static SPA
from `client/dist` at `/` and the Express API at `/api/*` (`api/index.js`).
Same-origin means no CORS setup, no cross-site cookies, and no API URL baked
into the bundle (`VITE_API_URL` stays unset — `client/src/api/client.js`
defaults to `/api`).

## One-time (Vercel dashboard, ~10 minutes)

1. **Project + production domain.** The Vercel project is **`mmmutnss`**
   (`.vercel/project.json` holds the link, so CLI deploys always go to it) and
   `https://mmmutnss.vercel.app` is a **verified production domain of that
   project**. Because the domain belongs to the project, every `vercel --prod`
   republishes it automatically — there is no manual `vercel alias set` step
   afterwards, and there should not be: a manual alias pins a hostname to one
   specific deployment, so the site would silently go stale on the next deploy.
   (The project also carries a secondary domain, `nssmmmut-eight.vercel.app`,
   which tracks production identically. `mmmutnss.vercel.app` is the one to
   share.)
2. **Environment variables** (Settings → Environment Variables, Production):
   - `MONGODB_URI` — the Atlas connection string (same one `sample-api` uses)
   - `JWT_SECRET` — long random string
   - `ADMIN_EMAILS=2025021122@mmmut.ac.in`
   - `GOOGLE_CLIENT_ID` / `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_JWT_SECRET` — copy from `sample-api`
   - `CLIENT_ORIGIN=https://mmmutnss.vercel.app,http://localhost:5173`
   - `ENABLE_DEV_LOGIN=false`, `NODE_ENV=production`
3. **Deploy**: from the repo root run `vercel --prod --yes` (the repo is linked
   to the `mmmutnss` project via `.vercel/`, so it needs no scope flag), **or**
   connect the GitHub repo + branch `bhaveshs-work` in Settings → Git so every
   push deploys automatically. Never deploy from `main` — it is not the
   working branch.
4. **Old projects**: after `mmmutnss` is verified, delete `sample-ui` and
   `sample-api` (their URLs die with them — update anything that referenced
   `sample-ui-ochre.vercel.app` / `sample-api-*.vercel.app`).

## External services to update once

- **Google Cloud Console** → Credentials → OAuth client → *Authorized
  JavaScript origins*: add `https://mmmutnss.vercel.app`
  (the GIS button needs the origin, not a redirect URI).
- **Supabase** → Authentication → URL Configuration: *Site URL*
  `https://mmmutnss.vercel.app`, and add it to *Redirect URLs*.

## Verify

```bash
curl https://mmmutnss.vercel.app/api/health          # {"ok":true,...}
curl https://mmmutnss.vercel.app/api/auth/config     # no "domain" key
# site loads at https://mmmutnss.vercel.app and sign-in works end to end
```

## Local dev (unchanged)

`npm run dev:server` (API on :4000) + `npm run dev:client` (Vite on :5173,
proxying `/api`) — see the root `package.json`.
