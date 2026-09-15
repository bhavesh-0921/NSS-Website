import { Award, BadgeCheck, Medal } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { studentApi } from '../../api/endpoints';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';

const TYPE_ICON = { certificate: Medal, title: Award, milestone: BadgeCheck, shoutout: Award };

export default function Achievements() {
  const { data, loading, error, refetch } = useApi(() => studentApi.achievements(), []);

  if (loading) return <LoadingState label="Loading achievements…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const recognitions = data.recognitions || [];
  const milestones = data.milestones || [];
  const summary = data.summary || { totalPoints: 0 };
  const nextMilestone = (milestones || []).find((m) => !m.achieved);

  return (
    <div className="max-w-4xl space-y-10">
      <section>
        <h2 className="font-display text-lg font-bold text-ink">Milestone progress</h2>
        <div className="card mt-3 p-6">
          <div className="flex items-end justify-between">
            <p className="font-display text-3xl font-bold text-accent-600">{summary.totalPoints} pts</p>
            {nextMilestone && (
              <p className="text-sm text-mauve">
                <span className="font-bold text-ink">{nextMilestone.points - summary.totalPoints} points</span> to “{nextMilestone.title}”
              </p>
            )}
          </div>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-ink-50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent-500 to-accent-600 transition-all duration-700"
              style={{ width: `${Math.min(100, (summary.totalPoints / (nextMilestone?.points || milestones[milestones.length - 1]?.points || 500)) * 100)}%` }}
            />
          </div>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {milestones.map((m) => (
              <li key={m.title} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${m.achieved ? 'border-emerald-200 bg-emerald-50/50' : 'border-lavender/50'}`}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${m.achieved ? 'bg-emerald-500 text-white' : 'bg-ink-50 text-mauve/70'}`}>
                  {m.achieved ? <BadgeCheck className="h-4 w-4" /> : <span className="font-mono text-[10px] font-bold">{m.points}</span>}
                </span>
                <div>
                  <p className={`text-sm font-bold ${m.achieved ? 'text-ink' : 'text-mauve/70'}`}>{m.title}</p>
                  <p className="text-xs text-mauve/70">{m.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-ink">Recognition</h2>
        {recognitions.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No recognition yet"
            text="NSS issues certificates, titles and shoutouts for outstanding verified service. Keep contributing."
            className="mt-3"
          />
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {recognitions.map((r) => {
              const Icon = TYPE_ICON[r.type] || Award;
              return (
                <article key={r._id} className="card relative overflow-hidden p-6">
                  <Icon className="absolute -right-3 -top-3 h-20 w-20 text-accent-50" />
                  <div className="relative">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-chip">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-display text-lg font-bold leading-snug text-ink">{r.title}</h3>
                    {r.description && <p className="mt-1.5 text-sm leading-relaxed text-mauve">{r.description}</p>}
                    <p className="mt-3 border-t border-lavender/50 pt-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-mauve/70">
                      {r.type} · {r.issuedBy} · {new Date(r.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
