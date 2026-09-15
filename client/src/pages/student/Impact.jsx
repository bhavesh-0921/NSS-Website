import { Trophy } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { studentApi, leaderboardApi } from '../../api/endpoints';
import Avatar from '../../components/ui/Avatar';
import { ErrorState, LoadingState, EmptyState } from '../../components/ui/States';

const ACTION_LABELS = {
  event_participation: 'Event participation',
  blood_donation: 'Blood donation',
  campaign_contribution: 'Campaign contribution',
  campaign_volunteer: 'Campaign volunteering',
  influence: 'Influenced a verified action',
  manual: 'NSS recognition',
};

const RANGES = [
  { key: 'monthly', label: 'Monthly' },
  { key: 'semester', label: 'Semester' },
  { key: 'yearly', label: 'Academic year' },
  { key: 'overall', label: 'All-time' },
];

export default function Impact() {
  const { data, loading, error, refetch } = useApi(() => studentApi.impact(), []);
  const { data: lb, loading: lbLoading, error: lbError } = useApi(() => leaderboardApi.get('overall'), []);

  if (loading) return <LoadingState label="Loading your impact…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const summary = data.summary || {};
  const rank = data.rank ?? null;
  const records = data.records || [];
  const rules = data.rules || [];

  return (
    <div className="max-w-5xl space-y-8">
      {/* summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-6">
          <p className="eyebrow">Impact points</p>
          <p className="mt-2 font-display text-4xl font-bold text-accent-600">{summary.totalPoints}</p>
          {rank && <p className="mt-1 text-xs font-semibold text-mauve/70">Rank #{rank} all-time</p>}
        </div>
        <div className="card p-6">
          <p className="eyebrow">Verified activities</p>
          <p className="mt-2 font-display text-4xl font-bold text-ink">{summary.totalActivities}</p>
          <p className="mt-1 text-xs text-mauve/70">Every point traces to a verified action</p>
        </div>
        <div className="card p-6">
          <p className="eyebrow">How points work</p>
          <ul className="mt-2 space-y-1 text-xs text-mauve">
            {rules.filter((r) => r.active).map((r) => (
              <li key={r.actionType} className="flex justify-between gap-2">
                <span>{ACTION_LABELS[r.actionType] || r.actionType}</span>
                <span className="font-mono font-bold text-accent-700">+{r.points}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* records */}
      <section>
        <h2 className="font-display text-lg font-bold text-ink">Point history</h2>
        {records.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No points yet"
            text="Points appear here when organisers verify your participation or contributions."
            className="mt-3"
          />
        ) : (
          <ul className="card mt-3 divide-y divide-lavender/50">
            {records.map((r) => (
              <li key={r._id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{r.title}</p>
                  <p className="mt-0.5 text-xs text-mauve/70">
                    {ACTION_LABELS[r.actionType] || r.actionType} · verified {new Date(r.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-accent-50 px-3 py-1.5 font-mono text-sm font-bold text-accent-700">+{r.points}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* leaderboard */}
      <section>
        <h2 className="font-display text-lg font-bold text-ink">Leaderboard — recognition for service</h2>
        <p className="mt-1 text-sm text-mauve">Ranked by verified activity. Donation amounts never appear here.</p>
        {lbLoading ? (
          <p className="mt-3 text-sm text-mauve/70">Loading leaderboard…</p>
        ) : lbError ? (
          <p className="mt-3 text-sm text-mauve/70">Couldn't load the leaderboard right now.</p>
        ) : (lb?.entries || []).length === 0 ? (
          <p className="mt-3 text-sm text-mauve/70">No ranked activity yet — verified work will appear here.</p>
        ) : (
          <ol className="card mt-3 divide-y divide-lavender/50">
            {(lb?.entries || []).map((e) => (
              <li key={e.studentId} className={`flex items-center gap-3 px-5 py-3 ${lb?.me?.rank === e.rank ? 'bg-accent-50/60' : ''}`}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs font-bold ${e.rank <= 3 ? 'bg-accent-600 text-white' : 'bg-ink-50 text-mauve'}`}>
                  {e.rank}
                </span>
                <Avatar name={e.name} src={e.profilePhoto} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {e.name} {lb?.me?.rank === e.rank && <span className="ml-1 rounded-full bg-accent-600 px-2 py-0.5 text-[10px] font-bold text-white">you</span>}
                  </p>
                  <p className="text-[11px] text-mauve/70">{[e.branch, e.year].filter(Boolean).join(' · ')} · {e.activities} verified activities</p>
                </div>
                <span className="shrink-0 font-mono text-sm font-bold text-accent-700">{e.points}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
