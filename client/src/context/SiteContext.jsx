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

function merge(base, override) {
  if (override === undefined || override === null) return base;
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const out = { ...base };
  for (const key of Object.keys(override)) out[key] = merge(base[key], override[key]);
  return out;
}

export function SiteProvider({ children }) {
  const [site, setSite] = useState(staticSite);

  useEffect(() => {
    let alive = true;
    publicApi
      .site()
      .then((res) => {
        if (alive && res?.site) setSite(merge(staticSite, res.site));
      })
      .catch(() => {
        // keep bundled defaults
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(() => site, [site]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
