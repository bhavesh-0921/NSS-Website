import { Link } from 'react-router-dom';
import useApi from '../../hooks/useApi';
import { publicApi } from '../../api/endpoints';
import { site } from '../../content/site';
import Reveal from '../ui/Reveal';
import { Skeleton } from '../ui/States';

/**
 * "04 — From the field": hairline photo grid, muted until hovered,
 * with a slow zoom on hover.
 */
export default function GalleryStrip() {
  const { data, loading, error } = useApi(() => publicApi.media('?limit=4'), []);
  // when the API is unreachable (pre-backend hosting), show the site's photo set
  const items = (data?.items?.length ? data.items : error ? site.demo.gallery : []).slice(0, 4);

  return (
    <section className="bg-paper py-24 sm:py-36">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className="eyebrow">From the field</p>
          <Link to="/gallery" className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50 underline decoration-ink/20 underline-offset-4 transition hover:text-ink">
            Open the archive →
          </Link>
        </div>

        {loading && (
          <div className="mt-10 grid grid-cols-2 gap-[2px] lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="aspect-[4/5] w-full !rounded-none" />
            ))}
          </div>
        )}

        {!loading && !error && (
          <div className="mt-10 grid grid-cols-2 gap-[2px] lg:grid-cols-4">
            {items.map((m, i) => (
              <Reveal key={m._id} delay={i * 90}>
                <figure className="group">
                  <div className="overflow-hidden">
                    <img
                      src={m.imageUrl}
                      alt={m.title}
                      loading="lazy"
                      className="aspect-[4/5] w-full object-cover opacity-90 transition duration-[2500ms] ease-out group-hover:scale-[1.05] group-hover:opacity-100"
                    />
                  </div>
                  <figcaption className="mt-2.5 font-mono text-[9px] uppercase tracking-[0.18em] text-ink/45">
                    {m.title}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
