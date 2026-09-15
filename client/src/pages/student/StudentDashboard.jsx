import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ClipboardList, Flame, HandHeart, MapPin, Trophy } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { studentApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import StatusPill from '../../components/ui/StatusPill';
import { EmptyState, ErrorState, LoadingState, Skeleton } from '../../components/ui/States';
import { dateRange } from '../../lib/format';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(() => studentApi.overview(), []);

  if (loading) return <LoadingState label="Loading your dashboard…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const { summary, rank } = data;
  const nextEvent = data.nextEvent || null;
  const pendingContributions = data.pendingContributions || [];
  const recentImpact = data.recentImpact || [];
  const leaderboard = data.leaderboard || [];
  const tiles = [
    { icon: Flame, label: 'Impact points', value: summary?.totalPoints ?? 0, to: '/student/impact' },
    { icon: Trophy, label: 'Rank (all-time)', value: rank ? `#${rank}` : '—', to: '/student/impact' },
    { icon: ClipboardList, label: 'Verified activities', value: summary?.totalActivities ?? 0, to: '/student/impact' },
    { icon: HandHeart, label: 'Events · Campaigns', value: `${summary?.events ?? 0} · ${summary?.campaigns ?? 0}`, to: '/student/events' },
  ];

  return (
    <div className="space-y-8">
      {/* welcome */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} src={user.profilePhoto} size="lg" />
          <div>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Hi, {user.name.split(' ')[0]}</h1>
            <p className="text-sm text-mauve">
              {[user.studentId, user.branch, user.year].filter(Boolean).join(' · ') || 'Complete your profile so organisers can verify you'}
            </p>
          </div>
        </div>
        {!user.studentId && (
          <Button to="/student/profile" variant="subtle" size="sm">
            Complete profile <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* tiles */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to} className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-pop">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-50 text-accent-600">
              <t.icon className="h-5 w-5" strokeWidth={1.9} />
            </span>
            <div>
              <p className="font-display text-2xl font-bold leading-none text-ink">{t.value}</p>
              <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-mauve/70">{t.label}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-6">
          {/* next event */}
          <section>
            <h2 className="font-display text-lg font-bold text-ink">Your next event</h2>
            {nextEvent ? (
              <div className="card mt-3 flex flex-col overflow-hidden sm:flex-row">
                <div className="relative h-36 shrink-0 overflow-hidden bg-ink-50 sm:h-auto sm:w-44">
                  <img src={nextEvent.image || '/images/hero-welcome.jpg'} alt={nextEvent.title} className="h-full w-full object-cover" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <StatusPill status="registered" />
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug text-ink">{nextEvent.title}</h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-mauve">
                    <CalendarDays className="h-3.5 w-3.5 text-accent-600" /> {dateRange(nextEvent.startDate, nextEvent.endDate)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-mauve">
                    <MapPin className="h-3.5 w-3.5 text-accent-600" /> {nextEvent.location}
                  </p>
                  <Link to={`/events/${nextEvent.slug}`} className="mt-auto pt-3 text-sm font-bold text-accent-700 hover:underline">
                    Event details →
                  </Link>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming events registered"
                text="Browse the directory and register — your spot shows up here."
                className="mt-3"
                action={<Button to="/events" size="sm">Find events</Button>}
              />
            )}
          </section>

          {/* pending actions */}
          {pendingContributions.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6">
              <h2 className="font-display text-lg font-bold text-ink">Needs your attention</h2>
              <ul className="mt-3 space-y-2.5">
                {pendingContributions.map((c) => (
                  <li key={c._id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-ink/70">
                      <span className="font-semibold text-ink">{c.campaign?.name}</span> —{' '}
                      {c.type === 'monetary' ? `payment pending (${c.amount})` : c.type === 'volunteer' ? 'volunteer slot pending verification' : 'collection pending'}
                    </span>
                    <Link to={`/campaigns/${c.campaign?.slug}/status`} className="text-xs font-bold text-accent-700 hover:underline">
                      View status →
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* recent activity */}
          <section>
            <h2 className="font-display text-lg font-bold text-ink">Recent verified activity</h2>
            {recentImpact.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-lavender p-6 text-sm text-mauve/70">
                Nothing verified yet. Points appear here once organisers verify your participation.
              </p>
            ) : (
              <ul className="card mt-3 divide-y divide-lavender/50">
                {recentImpact.map((r) => (
                  <li key={r._id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{r.title}</p>
                      <p className="text-xs text-mauve/70">{new Date(r.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-accent-50 px-2.5 py-1 font-mono text-xs font-bold text-accent-700">+{r.points}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* leaderboard card */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">Semester leaderboard</h2>
            <Link to="/student/impact" className="text-xs font-bold text-accent-700 hover:underline">Full view →</Link>
          </div>
          <div className="card mt-3 overflow-hidden">
            {leaderboard.length === 0 ? (
              <p className="p-6 text-sm text-mauve/70">No verified activity this semester yet.</p>
            ) : (
              <ol className="divide-y divide-lavender/50">
                {leaderboard.map((e) => (
                  <li key={e.studentId} className="flex items-center gap-3 px-5 py-3">
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs font-bold ${e.rank <= 3 ? 'bg-accent-600 text-white' : 'bg-ink-50 text-mauve'}`}>
                      {e.rank}
                    </span>
                    <Avatar name={e.name} src={e.profilePhoto} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{e.name}</p>
                      <p className="text-[11px] text-mauve/70">{[e.branch, e.year].filter(Boolean).join(' · ')}</p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-accent-700">{e.points}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="border-t border-lavender/50 bg-ink-50/60 px-5 py-3 text-xs text-mauve">
              {rank ? <>You are <span className="font-bold text-ink">#{rank}</span> all-time with <span className="font-bold text-accent-700">{summary.totalPoints} points</span>.</> : 'Register and get verified to enter the leaderboard.'}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
