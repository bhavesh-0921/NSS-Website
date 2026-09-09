import { Download, FileText } from 'lucide-react';
import useApi from '../hooks/useApi';
import { publicApi } from '../api/endpoints';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import Button from '../components/ui/Button';

export default function Reports() {
  const { data, loading, error, refetch } = useApi(() => publicApi.reports(), []);
  const items = data?.items || [];

  return (
    <>
      <header className="border-b border-lavender/50 bg-white py-14">
        <div className="container-page">
          <p className="eyebrow">Institutional memory</p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-5xl">Reports &amp; archive.</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mauve">
            Every year, documented. These reports are part of a growing archive so that knowledge outlives any single batch
            of volunteers.
          </p>
        </div>
      </header>

      <div className="bg-paper py-12">
        <div className="container-page">
          {loading && <LoadingState label="Loading reports…" />}
          {error && <ErrorState error={error} onRetry={refetch} />}
          {!loading && !error && items.length === 0 && (
            <EmptyState icon={FileText} title="No reports published yet" text="Annual reports will appear here after publication." />
          )}

          <div className="grid gap-6 md:grid-cols-2">
            {!loading &&
              !error &&
              items.map((r) => (
                <article key={r._id} className="card flex flex-col overflow-hidden sm:flex-row">
                  <div className="relative h-44 shrink-0 overflow-hidden bg-ink-50 sm:h-auto sm:w-44">
                    <img src={r.coverImage || '/images/hero-welcome.jpg'} alt={`${r.title} ${r.year}`} className="h-full w-full object-cover" loading="lazy" />
                    <span className="absolute left-3 top-3 rounded-[3px] bg-white/95 px-3 py-1 font-mono text-[10px] font-bold text-ink">
                      {r.year}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="eyebrow">{r.type === 'annual' ? 'Annual report' : r.type}</p>
                    <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                      {r.title} {r.year}
                    </h2>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-mauve">{r.summary}</p>

                    {r.stats && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {Object.entries(r.stats).slice(0, 4).map(([k, v]) => (
                          <span key={k} className="rounded-[3px] bg-ink-50 px-2.5 py-1 text-[11px] font-semibold text-mauve">
                            {v?.toLocaleString?.('en-IN') ?? v} {k}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-5">
                      {r.pdfUrl ? (
                        <Button href={r.pdfUrl} size="sm">
                          <Download className="h-4 w-4" /> Download PDF
                        </Button>
                      ) : (
                        <span className="inline-block rounded-[3px] bg-ink-50 px-4 py-2 text-xs font-semibold text-mauve/70">
                          PDF pending upload
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
