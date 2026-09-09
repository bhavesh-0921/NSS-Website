import { Link } from 'react-router-dom';
import { CalendarCheck2, ClipboardCheck, PackageSearch, ScrollText, Users } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import StatTile from '../../components/admin/StatTile';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { dateRange, fmtDateTime } from '../../lib/format';

export default function AdminDashboard() {
  const { data, loading, error, refetch } = useApi(() => adminApi.overview(), []);

  if (loading) return <LoadingState label="Loading overview…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const { counts, recentAudit, upcomingEvents } = data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Operations overview</h1>
        <p className="mt-1 text-sm text-mauve">Everything NSS needs to run — queues first, records second.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatTile icon={ClipboardCheck} tone="amber" label="Attendance to verify" value={counts.pendingAttendance} hint="Past events" to="/admin/events" />
        <StatTile icon={PackageSearch} tone="red" label="Contributions to verify" value={counts.pendingVerification} to="/admin/contributions" />
        <StatTile icon={Users} tone="ink" label="Registered students" value={counts.students} to="/admin/students" />
        <StatTile icon={CalendarCheck2} tone="green" label="Registrations (live)" value={counts.registrations} to="/admin/events" />
        <StatTile icon={ScrollText} tone="violet" label="Contributions total" value={counts.contributions} to="/admin/contributions" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">Upcoming events</h2>
            <Link to="/admin/events" className="text-xs font-bold text-accent-700 hover:underline">Manage →</Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="mt-4 text-sm text-mauve/70">No upcoming events. Create one from the Events tab.</p>
          ) : (
            <ul className="mt-4 divide-y divide-lavender/50">
              {upcomingEvents.map((e) => (
                <li key={e._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link to={`/admin/events/${e._id}/participants`} className="truncate text-sm font-semibold text-ink hover:text-accent-700">
                      {e.title}
                    </Link>
                    <p className="text-xs text-mauve/70">{dateRange(e.startDate, e.endDate)} · {e.category}</p>
                  </div>
                  {e.registrationOpen ? (
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">Open</span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-ink-50 px-2.5 py-1 text-[11px] font-bold text-mauve">Closed</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">Recent activity (audit trail)</h2>
          <ul className="mt-4 space-y-3">
            {recentAudit.map((a) => (
              <li key={a._id} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" />
                <div className="min-w-0">
                  <p className="text-ink/70">
                    <span className="font-mono text-xs font-bold text-ink">{a.action}</span>
                    {a.actor ? ` — ${a.actor.name}` : ''}
                  </p>
                  <p className="text-[11px] text-mauve/70">{fmtDateTime(a.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
