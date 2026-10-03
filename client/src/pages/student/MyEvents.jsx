import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { eventsApi, studentApi } from '../../api/endpoints';
import StatusPill from '../../components/ui/StatusPill';
import Button from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { dateRange } from '../../lib/format';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

export default function MyEvents() {
  const { data, loading, error, refetch } = useApi(() => studentApi.registrations(), []);
  // Both pieces of state are declared BEFORE the loading/error early returns
  // below. A hook after an early return only runs once the data has landed, so
  // the first render (loading) would use fewer hooks than the second — React
  // throws #310, "rendered more hooks than during the previous render".
  const [confirmReg, setConfirmReg] = useState(null);
  const [cancel, setCancel] = useState({ busy: false, error: null });

  if (loading) return <LoadingState label="Loading your registrations…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const items = data.items || [];
  const now = Date.now();
  const upcoming = items.filter((r) => new Date(r.event.endDate) >= now);
  const past = items.filter((r) => new Date(r.event.endDate) < now);

  async function cancelReg() {
    const slug = confirmReg;
    if (!slug) return;
    setCancel({ busy: true, error: null });
    try {
      await eventsApi.cancel(slug);
      setConfirmReg(null);
      refetch();
    } catch (e) {
      setCancel({ busy: false, error: e.message });
    } finally {
      setCancel((c) => ({ ...c, busy: false }));
    }
  }

  return (
    <div className="max-w-4xl space-y-8">
      <section>
        <h2 className="font-display text-lg font-bold text-ink">Upcoming</h2>
        {upcoming.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Nothing coming up"
            text="Register for events and they'll appear here."
            className="mt-3"
            action={<Button to="/events" size="sm">Browse events</Button>}
          />
        ) : (
          <ul className="mt-3 space-y-3">
            {upcoming.map((r) => (
              <li key={r._id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-50 text-center">
                  <div>
                    <p className="font-display text-lg font-bold leading-none text-accent-700">{new Date(r.event.startDate).getDate()}</p>
                    <p className="text-[9px] font-bold uppercase text-accent-600">{new Date(r.event.startDate).toLocaleDateString('en-IN', { month: 'short' })}</p>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={`/events/${r.event.slug}`} className="font-display text-base font-bold text-ink hover:text-accent-700">
                    {r.event.title}
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-mauve">
                    <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {dateRange(r.event.startDate, r.event.endDate)}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {r.event.location}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status="registered" />
                  {r.event.computedStatus === 'upcoming' && (
                    <button
                      onClick={() => setConfirmReg(r.event.slug)}
                      disabled={cancel.busy}
                      className="text-xs font-semibold text-mauve/70 transition hover:text-red-600 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {cancel.error && <p className="mt-3 text-xs font-semibold text-red-600">{cancel.error}</p>}
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-ink">Past</h2>
        {past.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-lavender p-6 text-sm text-mauve/70">No past events yet.</p>
        ) : (
          <ul className="card mt-3 divide-y divide-lavender/50">
            {past.map((r) => (
              <li key={r._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <Link to={`/events/${r.event.slug}`} className="text-sm font-bold text-ink hover:text-accent-700">
                    {r.event.title}
                  </Link>
                  <p className="text-xs text-mauve/70">{dateRange(r.event.startDate, r.event.endDate)} · {r.event.category}</p>
                </div>
                {r.verifiedAt ? (
                  <span className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1">Verified · +20 points</span>
                  </span>
                ) : (
                  <StatusPill status={r.attendanceStatus === 'absent' ? 'absent' : 'pending'} label={r.attendanceStatus === 'absent' ? 'Marked absent' : 'Attendance pending'} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmReg)}
        onClose={() => setConfirmReg(null)}
        onConfirm={cancelReg}
        busy={cancel.busy}
        title="Cancel registration"
        body="Your registration will be withdrawn and the spot freed up. This cannot be undone."
        confirmLabel="Cancel registration"
      />
    </div>
  );
}
