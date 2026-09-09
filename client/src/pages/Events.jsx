import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import useApi from '../hooks/useApi';
import { eventsApi } from '../api/endpoints';
import EventCard from '../components/cards/EventCard';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { site } from '../content/site';
import { CalendarX2 } from 'lucide-react';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
];

const CATEGORIES = ['All', 'Blood Donation', 'Environment', 'Cleanliness', 'Health', 'Education', 'Awareness', 'Orientation'];

export default function Events() {
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('All');
  const [q, setQ] = useState('');

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (status !== 'all') p.set('status', status);
    if (category !== 'All') p.set('category', category);
    if (q.trim()) p.set('q', q.trim());
    const s = p.toString();
    return s ? `?${s}` : '';
  }, [status, category, q]);

  const { data, loading, error, refetch } = useApi(() => eventsApi.list(query), [query]);
  // when the API is unreachable (pre-backend hosting), show the demo directory
  const demoItems = useMemo(() => {
    let list = site.demo.events;
    if (status !== 'all') list = list.filter((e) => e.computedStatus === status);
    if (category !== 'All') list = list.filter((e) => e.category === category);
    if (q.trim()) {
      const hay = `${q.trim().toLowerCase()}`;
      list = list.filter((e) => `${e.title} ${e.description} ${e.location}`.toLowerCase().includes(hay));
    }
    return list;
  }, [status, category, q]);
  const items = data?.items?.length ? data.items : error ? demoItems : [];

  return (
    <>
      <header className="border-b border-lavender/50 bg-white py-14">
        <div className="container-page">
          <p className="eyebrow">Event directory</p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-5xl">Every NSS event, one place.</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mauve">
            No more hunting through Instagram or WhatsApp for registration links. Discover what is happening, register with
            your MMMUT account, and build your verified service record.
          </p>
        </div>
      </header>

      <div className="bg-paper py-12">
        <div className="container-page">
          {/* filters */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5 rounded-[3px] border border-lavender bg-white p-1.5" role="tablist" aria-label="Filter by status">
              {STATUS_TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={status === t.key}
                  onClick={() => setStatus(t.key)}
                  className={`rounded-[3px] px-4 py-2 text-sm font-semibold transition ${
                    status === t.key ? 'bg-ink-900 text-white' : 'text-mauve hover:bg-ink-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/70" />
                <span className="sr-only">Search events</span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search events…"
                  className="input w-full pl-10 sm:w-60"
                />
              </label>
              <label className="relative flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-mauve/70" />
                <span className="sr-only">Filter by category</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="input sm:w-48">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c === 'All' ? 'All categories' : c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-mauve/70">
            {loading ? 'Loading…' : `${items.length} event${items.length === 1 ? '' : 's'}`}
          </p>



          {loading && (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="card overflow-hidden">
                  <Skeleton className="h-44 w-full rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-5 w-4/5" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && items.length === 0 && (
            <EmptyState
              icon={CalendarX2}
              title={status === 'all' && category === 'All' && !q.trim() ? 'No events announced yet' : 'No events match these filters'}
              text={
                status === 'all' && category === 'All' && !q.trim()
                  ? 'AAYANSH 2026 — the flagship Diwali donation campaign — is live now. New events are announced here as they are scheduled.'
                  : 'Try a different status or category — or clear the search.'
              }
              className="mt-6"
              action={
                status === 'all' && category === 'All' && !q.trim() ? (
                  <Link
                    to="/campaigns/aayansh"
                    className="rounded-[2px] border border-accent-600 bg-accent-600 px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-white transition hover:bg-accent-700"
                  >
                    Open AAYANSH
                  </Link>
                ) : (
                  <button
                    onClick={() => { setStatus('all'); setCategory('All'); setQ(''); }}
                    className="rounded-[2px] border border-ink/25 px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink transition hover:border-ink hover:bg-ink hover:text-paper"
                  >
                    Clear filters
                  </button>
                )
              }
            />
          )}

          {!loading && !error && items.length > 0 && (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((e) => (
                <EventCard key={e._id} event={e} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
