import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { site as staticSite } from '../content/site';
import { publicApi } from '../api/endpoints';

/**
 * Live site content. The bundled `site.js` is the default/fallback; anything
 * the admin team saves in Admin → Site Content (hero slides, about photos,
 * video) is deep-merged over it, so the site copy and photos can change
 * without a redeploy — and never break if the API is unreachable.
 */
const SiteContext = createContext(staticSite);

const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Last-known live content, cached per bundle so a saved site update paints on
// the very first frame of the next visit instead of flashing the code defaults.
const CACHE_KEY = 'nss.site.v1';
const CACHE_VERSION = staticSite.__version || 1;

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

function merge(base, override) {
  if (override === undefined || override === null) return base;
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const out = { ...base };
  for (const key of Object.keys(override)) out[key] = merge(base[key], override[key]);
  return out;
}

export function SiteProvider({ children }) {
  // First paint: cached live content if we have it (no flash), else bundled defaults.
  const [site, setSite] = useState(() => {
    const cached = readCache();
    return cached ? merge(staticSite, cached) : staticSite;
  });

  useEffect(() => {
    let alive = true;
    publicApi
      .site()
      .then((res) => {
        if (!alive) return;
        if (res?.site) {
          const merged = merge(staticSite, res.site);
          setSite(merged);
          writeCache(merged);
        } else {
          // Admin has never saved — drop any stale cache so the flash-free
          // first paint matches what the API would return anyway.
          try { localStorage.removeItem(CACHE_KEY); } catch { /* ignore */ }
        }
      })
      .catch(() => {
        // keep whatever is already painted (cache or bundled defaults)
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(() => site, [site]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
