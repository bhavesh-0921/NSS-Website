import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import useApi from '../hooks/useApi';
import { publicApi } from '../api/endpoints';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { fmtDate } from '../lib/format';

export default function Gallery() {
  const { data, loading, error, refetch } = useApi(() => publicApi.media('?limit=60'), []);
  const [category, setCategory] = useState('All');
  const [lightbox, setLightbox] = useState(null);

  // The Media collection is the source of truth — no bundled stock photos.
  const items = data?.items || [];
  const categories = useMemo(() => ['All', ...new Set(items.map((i) => i.category).filter(Boolean))], [items]);
  const filtered = category === 'All' ? items : items.filter((i) => i.category === category);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!lightbox) return undefined;
    const prevActive = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      prevActive?.focus?.();
    };
  }, [lightbox]);

  return (
    <>
      <header className="border-b border-lavender/50 bg-white py-14">
        <div className="container-page">
          <p className="eyebrow">Media archive</p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-5xl">Moments from the field.</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mauve">
            Real photographs from NSS MMMUT campaigns — the institutional memory of what we built together.
          </p>
        </div>
      </header>

      <div className="bg-paper py-12">
        <div className="container-page">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`rounded-[3px] px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/50 ${
                  category === c ? 'bg-ink-900 text-white' : 'bg-white text-mauve hover:bg-ink-50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {loading && <LoadingState label="Loading photos…" />}
          {error && <ErrorState error={error} onRetry={refetch} className="mt-8" />}
          {!loading && !error && filtered.length === 0 && (
            <EmptyState icon={Camera} title={category === 'All' ? 'No photos published yet' : 'No photos in this category yet'} text={category === 'All' ? 'The NSS team publishes real event photographs from Admin → Photos & Gallery.' : undefined} className="mt-8" />
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="mt-8 columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
              {filtered.map((m) => (
                <button
                  key={m._id}
                  onClick={() => setLightbox(m)}
                  className="group relative block w-full overflow-hidden rounded-2xl text-left shadow-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-500/40"
                >
                  <img src={m.imageUrl} alt={m.title} loading="lazy" className="w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-900/85 to-transparent p-4 pt-12">
                    <span className="block font-display text-sm font-bold text-white">{m.title}</span>
                    {m.year && <span className="mt-0.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-accent-300">{m.year}</span>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-ink-900/85 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-pop" onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.imageUrl} alt={lightbox.title} className="max-h-[70vh] w-full object-cover" />
            <div className="flex items-start justify-between gap-4 p-5">
              <div>
                <p className="font-display text-lg font-bold text-ink">{lightbox.title}</p>
                {lightbox.caption && <p className="mt-1 text-sm text-mauve">{lightbox.caption}</p>}
                <p className="mt-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-mauve/70">
                  {lightbox.category} · {fmtDate(lightbox.takenAt)}
                </p>
              </div>
              <button
                ref={closeRef}
                onClick={() => setLightbox(null)}
                aria-label="Close"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-[3px] bg-ink-50 text-mauve hover:bg-lavender/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
