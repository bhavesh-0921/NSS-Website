import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, HandHeart, IndianRupee, MapPin, Package, Users } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { campaignApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusPill from '../../components/ui/StatusPill';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States';
import { dateRange, inr } from '../../lib/format';

/**
 * Campaign landing page — works for a live donation drive, an upcoming
 * campaign and an event-series alike, purely from campaign configuration.
 */
export default function CampaignLanding() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(() => campaignApi.detail(slug), [slug]);

  if (loading) return <LoadingState label="Loading campaign…" />;
  if (error) {
    // A campaign that has finished or moved should read as "not open", never
    // as a crash — stale links are the common case, outages are the rare one.
    if (error.status === 404) {
      return (
        <div className="container-page py-20">
          <EmptyState
            title="This campaign isn’t open right now"
            text="It may have finished, or moved. Everything the cell is currently running lives in the event directory."
            action={
              <Button to="/events" size="lg">
                Explore events
              </Button>
            }
          />
        </div>
      );
    }
    return (
      <div className="container-page py-16">
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { campaign, publicStats, myContributions } = data;
  const cfg = campaign.configuration || {};
  const status = campaign.computedStatus;
  const active = status === 'active';
  const isSeries = campaign.type === 'event-series';

  return (
    <>
      {/* hero */}
      <div className="relative h-[420px] overflow-hidden bg-ink-900 sm:h-[480px]">
        <img src={campaign.image || '/images/hero-aayansh.jpg'} alt={campaign.name} className="h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/50 to-ink-900/20" />
        <div className="container-page absolute inset-x-0 bottom-0 pb-10">
          <Link to="/initiatives" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-white/70 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> All initiatives
          </Link>
          <Badge tone={active ? 'orange' : 'light'} className={active ? '' : 'bg-black/40'}>
            {status === 'active' ? 'Campaign active' : status === 'upcoming' ? 'Starts soon' : 'Completed'}
          </Badge>
          <h1 className="mt-3 font-display text-4xl font-bold text-white sm:text-6xl">{campaign.name}</h1>
          <p className="mt-2 max-w-xl text-lg font-medium text-accent-300">{campaign.tagline}</p>
          <p className="mt-2 flex items-center gap-2 text-sm text-white/70">
            <CalendarDays className="h-4 w-4" /> {dateRange(campaign.startDate, campaign.endDate)}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {active ? (
              <>
                <Button to={`/campaigns/${slug}/register`} size="lg">
                  <HandHeart className="h-4 w-4" /> {user ? 'Contribute now' : 'Sign in & contribute'}
                </Button>
                {user && (
                  <Button to={`/campaigns/${slug}/status`} variant="outline-light" size="lg">
                    My contribution status
                  </Button>
                )}
              </>
            ) : status === 'upcoming' ? (
              <Button to="/events" variant="outline-light" size="lg" disabled>
                Registrations open {new Date(campaign.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
              </Button>
            ) : (
              <Button to="/events" variant="outline-light" size="lg">
                See our other work
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-paper py-16">
        <div className="container-page space-y-16">
          {/* the cause */}
          <section className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="eyebrow">The cause</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">Why {campaign.name.split(' ')[0]} exists</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink/70">{campaign.cause}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/70">{campaign.description}</p>
            </div>

            {/* live stats */}
            <div className="card h-fit p-7">
              <p className="eyebrow">Live from the platform</p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                {[
                  { icon: Users, label: 'Contributors', value: publicStats.contributors },
                  { icon: Package, label: 'Items pledged', value: publicStats.itemsCollected },
                  { icon: IndianRupee, label: 'Funds raised', value: inr(publicStats.fundsRaised) },
                  { icon: HandHeart, label: 'Volunteers', value: publicStats.volunteers },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl bg-ink-50/80 p-4">
                    <s.icon className="h-4 w-4 text-accent-600" />
                    <p className="mt-2 font-display text-2xl font-bold text-ink">{s.value}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-mauve/70">{s.label}</p>
                  </div>
                ))}
              </div>
              {user && myContributions?.length > 0 && (
                <div className="mt-5 border-t border-lavender/50 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-mauve/70">Your contributions</p>
                  <ul className="mt-2.5 space-y-2">
                    {myContributions.slice(0, 3).map((c) => (
                      <li key={c._id} className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate text-ink/70">
                          {c.type === 'monetary' ? inr(c.amount) : c.type === 'volunteer' ? c.volunteerRole : `${c.quantity} × ${c.itemType}`}
                        </span>
                        <StatusPill status={c.verificationStatus} />
                      </li>
                    ))}
                  </ul>
                  <Link to={`/campaigns/${slug}/status`} className="mt-3 inline-block text-xs font-bold text-accent-700 hover:underline">
                    View full status →
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* how it works / sub-events */}
          {isSeries ? (
            <section>
              <p className="eyebrow">The three events</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">What GOONJ is made of</h2>
              <div className="mt-6 grid gap-5 md:grid-cols-3">
                {(cfg.subEvents || []).map((s, i) => (
                  <div key={s.name} className="card p-6">
                    <span className="font-mono text-xs font-bold text-accent-500">0{i + 1}</span>
                    <h3 className="mt-2 font-display text-xl font-bold text-ink">{s.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-mauve">{s.description}</p>
                  </div>
                ))}
              </div>
              <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-700">
                Team registrations, submissions and judging open closer to the festival. This page will switch to the
                registration flow automatically.
              </p>
            </section>
          ) : (
            <section>
              <p className="eyebrow">How it works</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">From your hands to theirs</h2>
              <div className="mt-6 grid gap-5 md:grid-cols-3">
                {[
                  { step: 'Register', text: 'Sign in with your Google account and choose what you will contribute — items, funds, or your time.' },
                  { step: 'Collection', text: cfg.acceptsPhysical ? 'Request a hostel pickup at a slot that suits you, or drop items at the NSS office desk.' : 'Contributions are coordinated by the NSS team.' },
                  { step: 'Verification & recognition', text: 'The team verifies every contribution. You earn impact points and your contribution shows on your service record.' },
                ].map((s, i) => (
                  <div key={s.step} className="card p-6">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-accent-600 font-display text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <h3 className="mt-3 font-display text-lg font-bold text-ink">{s.step}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-mauve">{s.text}</p>
                  </div>
                ))}
              </div>

              {active && (
                <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-3xl border border-accent-100 bg-accent-50/60 p-7 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-xl font-bold text-ink">Ready to contribute?</h3>
                    <p className="mt-1 text-sm text-ink/70">
                      Items, funds or volunteering — the whole flow takes under two minutes.
                    </p>
                  </div>
                  <Button to={`/campaigns/${slug}/register`} size="lg">
                    {user ? 'Start contribution' : 'Sign in & contribute'}
                  </Button>
                </div>
              )}

              {(cfg.dropOffLocations?.length > 0 || cfg.pickupSlots?.length > 0) && (
                <div className="mt-8 grid gap-5 md:grid-cols-2">
                  {cfg.dropOffLocations?.length > 0 && (
                    <div className="card p-6">
                      <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                        <MapPin className="h-4 w-4 text-accent-600" /> Drop-off points
                      </h3>
                      <ul className="mt-3 space-y-3">
                        {cfg.dropOffLocations.map((l) => (
                          <li key={l.name} className="text-sm">
                            <p className="font-semibold text-ink">{l.name}</p>
                            <p className="text-mauve">{l.description}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {cfg.pickupSlots?.length > 0 && (
                    <div className="card p-6">
                      <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                        <CalendarDays className="h-4 w-4 text-accent-600" /> Pickup slots
                      </h3>
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {cfg.pickupSlots.map((s) => (
                          <li key={s} className="rounded bg-ink-50 px-3 py-1.5 text-xs font-semibold text-ink/70">
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
