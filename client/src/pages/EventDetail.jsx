import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, HeartHandshake, IndianRupee, Info, MapPin, Package, Ticket, UserCheck, Users } from 'lucide-react';
import useApi from '../hooks/useApi';
import { eventsApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/cards/EventCard';
import StatusPill from '../components/ui/StatusPill';
import Button from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/States';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { dateRange, timeRange } from '../lib/format';

export default function EventDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(() => eventsApi.detail(slug), [slug]);
  const [referrerEmail, setReferrerEmail] = useState('');
  const [regState, setRegState] = useState({ busy: false, msg: null, error: null });
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelState, setCancelState] = useState({ busy: false, error: null });

  if (loading) return <LoadingState label="Loading event…" />;
  if (error) {
    return (
      <div className="container-page py-16">
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { event, registeredCount, myRegistration, related } = data;
  const open = event.registrationState === 'open';
  const completed = event.computedStatus === 'completed';
  const registered = Boolean(myRegistration);
  // A donation event takes no registrations: students give, they don't sign up.
  const isDonation = Boolean(event.donation?.enabled);

  async function register() {
    setRegState({ busy: true, msg: null, error: null });
    try {
      await eventsApi.register(slug, referrerEmail.trim() ? { referrerEmail: referrerEmail.trim() } : {});
      setRegState({ busy: false, msg: 'You are registered! Check your dashboard for details.', error: null });
      refetch();
    } catch (e) {
      setRegState({ busy: false, msg: null, error: e.message });
    }
  }

  async function cancel() {
    setConfirmCancel(false);
    setCancelState({ busy: true, error: null });
    try {
      await eventsApi.cancel(slug);
      setCancelState({ busy: false, error: null });
      refetch();
    } catch (e) {
      setCancelState({ busy: false, error: e.message });
    }
  }

  return (
    <>
      {/* banner */}
      <div className="relative h-72 overflow-hidden bg-ink-900 sm:h-96">
        <img src={event.image || '/images/hero-welcome.jpg'} alt={event.title} className="h-full w-full object-cover opacity-85" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/40 to-ink-900/10" />
        <div className="container-page absolute inset-x-0 bottom-0 pb-8">
          <Link to="/events" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-white/70 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> All events
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-accent-600 px-3.5 py-1.5 text-xs font-bold text-white">{event.category}</span>
            <span className="rounded bg-white/15 px-3.5 py-1.5 text-xs font-bold capitalize text-white backdrop-blur-sm">
              {event.computedStatus}
            </span>
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-bold text-white sm:text-5xl">{event.title}</h1>
        </div>
      </div>

      <div className="bg-paper py-12">
        <div className="container-page grid gap-10 lg:grid-cols-[1fr_380px]">
          {/* main */}
          <div className="min-w-0">
            <p className="text-[15px] leading-relaxed text-ink/70">{event.description}</p>

            {event.longDescription && (
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold text-ink">About this event</h2>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/70">{event.longDescription}</p>
              </section>
            )}

            {event.whyItMatters && (
              <section className="mt-8 rounded-2xl border border-accent-100 bg-accent-50/60 p-6">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                  <HeartHandshake className="h-5 w-5 text-accent-600" /> Why this matters
                </h2>
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink/70">{event.whyItMatters}</p>
              </section>
            )}

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {event.whatStudentsDo && (
                <div className="card p-6">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                    <UserCheck className="h-4 w-4 text-accent-600" /> What students will do
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{event.whatStudentsDo}</p>
                </div>
              )}
              {event.whoCanParticipate && (
                <div className="card p-6">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                    <Info className="h-4 w-4 text-accent-600" /> Who can participate
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{event.whoCanParticipate}</p>
                </div>
              )}
            </div>

            {completed && event.report?.summary && (
              <section id="report" className="mt-8 scroll-mt-24 rounded-2xl border border-lavender bg-ink-50 p-6 sm:p-8">
                <p className="eyebrow">Event report</p>
                <p className="mt-3 font-display text-lg font-bold leading-relaxed text-ink">{event.report.summary}</p>
                {event.report.objectives && (
                  <p className="mt-3 text-sm leading-relaxed text-ink/70"><span className="font-bold text-ink">Objective:</span> {event.report.objectives}</p>
                )}
                {event.report.activities && (
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/70"><span className="font-bold text-ink">Activities:</span> {event.report.activities}</p>
                )}
                {event.report.impactNumbers && (
                  <div className="mt-5 grid grid-cols-3 gap-3">
                    {[
                      ['Participants', event.report.impactNumbers.participants],
                      ['People reached', event.report.impactNumbers.peopleReached],
                      [event.category === 'Blood Donation' ? 'Units collected' : 'Items', event.report.impactNumbers.itemsCollected],
                    ].map(([label, v]) => (
                      <div key={label} className="rounded-xl bg-white p-4 text-center shadow-card">
                        <p className="font-display text-2xl font-bold text-accent-600">{v ?? 0}</p>
                        <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-mauve/70">{label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {related.length > 0 && (
              <section className="mt-12">
                <h2 className="font-display text-xl font-bold text-ink">Related events</h2>
                <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map((e) => (
                    <EventCard key={e._id} event={{ ...e, registeredCount: 0 }} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            {/* AAYANSH'26 — the donation drive. Sits above registration because
                for this event, giving IS the way to take part. */}
            {event.donation?.enabled && (
              <div className="overflow-hidden border border-accent-200 bg-accent-50/50">
                <div className="bg-accent-600 px-6 py-3">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-white">
                    Donation drive open
                  </p>
                </div>
                <div className="p-6">
                  <h2 className="font-display text-xl font-bold text-ink">
                    {event.donation.headline || 'Give what you can — money or materials.'}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink/70">
                    {event.donation.intro ||
                      'Donate any amount online, or pledge stationery items for students who need them.'}
                  </p>

                  <div className="mt-5 space-y-2.5">
                    {event.donation.acceptsMoney !== false && (
                      <Button to={`/events/${slug}/donate`} variant="cta" size="lg" className="w-full">
                        <IndianRupee className="h-4 w-4" /> Donate money
                      </Button>
                    )}
                    {event.donation.acceptsItems !== false && (
                      <Button to={`/events/${slug}/donate`} variant="outline" size="lg" className="w-full">
                        <Package className="h-4 w-4" /> {event.donation.itemsLabel || 'Donate stationery'}
                      </Button>
                    )}
                    <Link
                      to={`/events/${slug}/donate/status`}
                      className="block pt-1 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-ink/50 underline decoration-ink/20 underline-offset-4 transition hover:text-accent-700 hover:decoration-accent-600"
                    >
                      Already donated? Check your status or download a receipt
                    </Link>
                  </div>

                  <p className="mt-5 border-t border-accent-200 pt-4 text-[11px] leading-relaxed text-mauve">
                    No sign-in needed. You will get a reference number, and the NSS team will message you on WhatsApp with
                    the collection details.
                  </p>
                </div>
              </div>
            )}

            {/* Registration is for attendance-based events only. On a donation
                event people simply give — there is nothing to register for — so
                the entire card (and the "N registered" line) is hidden. */}
            {!isDonation && (
            <div className="card p-6">
              <dl className="space-y-4 text-sm">
                <div className="flex gap-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                  <div>
                    <dt className="font-bold text-ink">{dateRange(event.startDate, event.endDate)}</dt>
                    <dd className="text-mauve">{timeRange(event.startDate, event.endDate)}</dd>
                  </div>
                </div>
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                  <dd className="text-ink/70">{event.location}</dd>
                </div>
                <div className="flex gap-3">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                  <dd className="text-ink/70">
                    <span className="font-bold text-ink">{registeredCount}</span> registered
                    {event.capacity > 0 ? ` · ${Math.max(event.capacity - registeredCount, 0)} spots left` : ''}
                  </dd>
                </div>
                <div className="flex gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                  <dd className="text-ink/70">
                    {event.registrationDeadline
                      ? `Registration closes ${new Date(event.registrationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                      : 'Registration deadline: event start'}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 border-t border-lavender/50 pt-5">
                {completed ? (
                  <Button to="/reports" variant="outline" className="w-full">
                    View full report
                  </Button>
                ) : registered ? (
                  <div className="space-y-3">
                    <StatusPill status="registered" className="w-full justify-center" />
                    {event.computedStatus === 'upcoming' && (
                      <button
                        onClick={() => setConfirmCancel(true)}
                        disabled={cancelState.busy}
                        className="w-full rounded py-2 text-xs font-semibold text-mauve/70 transition hover:text-red-600 disabled:opacity-50"
                      >
                        {cancelState.busy ? 'Cancelling…' : 'Cancel registration'}
                      </button>
                    )}
                    {cancelState.error && <p className="text-xs font-medium text-red-600">{cancelState.error}</p>}
                  </div>
                ) : open ? (
                  <div className="space-y-3">
                    {user ? (
                      <>
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-semibold text-mauve">
                            Inspired by a friend? Their MMMUT email (optional)
                          </span>
                          <input
                            value={referrerEmail}
                            onChange={(e) => setReferrerEmail(e.target.value)}
                            placeholder="friend@mmmut.ac.in"
                            type="email"
                            className="input"
                          />
                        </label>
                        <Button onClick={register} disabled={regState.busy} className="w-full" size="lg">
                          <Ticket className="h-4 w-4" /> {regState.busy ? 'Registering…' : 'Register now'}
                        </Button>
                      </>
                    ) : (
                      <Button to={`/login?next=${encodeURIComponent(`/events/${slug}`)}`} className="w-full" size="lg">
                        Sign in to register
                      </Button>
                    )}
                    {regState.msg && <p className="text-xs font-semibold text-emerald-600">{regState.msg}</p>}
                    {regState.error && <p className="text-xs font-semibold text-red-600">{regState.error}</p>}
                    <p className="text-[11px] leading-relaxed text-mauve/70">
                      If a friend inspired you to register, add their MMMUT email above so the cell can thank them.
                    </p>
                  </div>
                ) : (
                  <StatusPill status="closed" className="w-full justify-center" />
                )}
              </div>
            </div>
            )}

            {!isDonation && (
              <div className="rounded-2xl border border-lavender/50 bg-white p-5 text-xs leading-relaxed text-mauve">
                Registration closes before the event. Bring a college ID and report to the coordinator on arrival.
              </div>
            )}
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={cancel}
        busy={cancelState.busy}
        title="Cancel registration"
        body="Your registration for this event will be withdrawn. You can re-register while registration is open."
        confirmLabel="Cancel registration"
      />
    </>
  );
}
