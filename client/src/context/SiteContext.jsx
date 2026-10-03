import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { site as staticSite } from '../content/site';
import { publicApi } from '../api/endpoints';

/**
 * Live site content. The bundled `site.js` is the default/fallback; anything
 * the admin team saves in Admin → Site Content (hero slides, about photos,
 * video) is deep-merged over it, so the site copy and photos can change
 * without a redeploy — and never break if the API is unreachable.
 *
 * The bundled defaults are a BUILD-TIME snapshot, which is precisely why they
 * must never be painted on a normal visit: they are the photos and headlines
 * the admin already replaced. So the app waits for the live content and shows
 * a neutral boot screen in the meantime. Nothing stale is ever visible, on a
 * new device or in incognito; the last-known copy is only used if the API is
 * genuinely unreachable.
 */
const SiteContext = createContext(staticSite);

const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Last-known live content, used ONLY as an offline/failure fallback (never as
// the first paint — that is what caused the stale-then-flash behaviour).
const CACHE_KEY = 'nss.site.v2';
const CACHE_VERSION = 2;

// If the API is slow or down we still show the site rather than an endless
// spinner — but this is the exception path, not the normal one.
const BOOT_TIMEOUT_MS = 4000;

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== CACHE_VERSION || !parsed.site) return null;
    return parsed.site;
  } catch {
    return null;
  }
}

function writeCache(merged) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ version: CACHE_VERSION, site: merged }));
  } catch {
    // private mode / quota — caching is best-effort only
  }
}

function clearCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignore */
  }
}

function merge(base, override) {
  if (override === undefined || override === null) return base;
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const out = { ...base };
  for (const key of Object.keys(override)) out[key] = merge(base[key], override[key]);
  return out;
}

// The inline script in index.html already started this request before the
// bundle was even parsed; reuse that promise instead of paying for a second
// round trip. Only valid for the single-project same-origin deploy.
function prefetchedSite() {
  if (import.meta.env.VITE_API_URL) return null;
  return window.__NSS_SITE__ instanceof Promise ? window.__NSS_SITE__ : null;
}

// Lets Admin → Site Content republish into this tab the moment a save lands,
// instead of waiting for the next full page load.
let refreshHandler = null;
export function refreshSite() {
  refreshHandler?.();
}

export function SiteProvider({ children }) {
  const [site, setSite] = useState(null);
  const [ready, setReady] = useState(false);
  // Shared by the boot fetch and the admin's "publish now" refresh, so both
  // merge + cache through one code path.
  const applyRef = useRef(() => {});

  useEffect(() => {
    let alive = true;
    let timer = null;

    const settle = () => {
      if (!alive) return;
      clearTimeout(timer);
      setReady(true);
    };

    const apply = (res) => {
      if (!alive) return;
      if (res?.site) {
        const merged = merge(staticSite, res.site);
        setSite(merged);
        writeCache(merged);
      } else {
        // Admin has never saved — drop any stale cache so the fallback matches
        // what the API would return anyway.
        clearCache();
        setSite((current) => current || staticSite);
      }
      settle();
    };
    applyRef.current = apply;

    // Belt and braces: never leave a visitor staring at the boot screen.
    timer = setTimeout(() => {
      if (!alive) return;
      setSite((current) => current || merge(staticSite, readCache()));
      settle();
    }, BOOT_TIMEOUT_MS);

    const source = prefetchedSite() || publicApi.site();
    source.then(apply).catch(() => {
      // API unreachable: keep the site usable with the last-known copy.
      if (!alive) return;
      setSite((current) => current || merge(staticSite, readCache()));
      settle();
    });

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  // Exposed for the admin console's "Save & publish" button.
  useEffect(() => {
    refreshHandler = () => {
      publicApi
        .site()
        .then((res) => applyRef.current(res))
        .catch(() => { /* the next full load will pick it up */ });
    };
    return () => {
      refreshHandler = null;
    };
  }, []);

  const value = useMemo(() => site || staticSite, [site]);
  if (!ready) return <BootScreen />;
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

/**
 * Neutral, on-brand placeholder shown while the live content loads. It is
 * deliberately empty of content — the whole point is that no stale photo or
 * headline is ever on screen while we wait.
 */
function BootScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-indigo-950">
      <div className="flex flex-col items-center gap-4">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-t-white" />
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-paper/60">
          NSS MMMUT
        </span>
      </div>
    </div>
  );
}

export const useSite = () => useContext(SiteContext);
