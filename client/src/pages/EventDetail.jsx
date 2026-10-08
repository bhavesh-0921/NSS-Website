import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Clock, HeartHandshake, IndianRupee, Info, MapPin, Package, Ticket, UserCheck, Users, X } from 'lucide-react';
import useApi from '../hooks/useApi';
import { eventsApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/cards/EventCard';
import StatusPill from '../components/ui/StatusPill';
import Button from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/States';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { dateRange, timeRange } from '../lib/format';
import { bannerImageFor } from '../lib/eventImages';

export default function EventDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(() => eventsApi.detail(slug), [slug]);
  const [referrerEmail, setReferrerEmail] = useState('');
  const [regState, setRegState] = useState({ busy: false, msg: null, error: null });
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelState, setCancelState] = useState({ busy: false, error: null });
  const [lightbox, setLightbox] = useState(null);

  // Banner + gallery photos. Computed with useMemo + optional chaining
  // because `data` is null on the first render while the API is still
  // loading — this must never throw, and must keep the same hook order on
  // every render (so NO early returns/hooks below this point).
  const bannerSrc = bannerImageFor(data?.event);
  const gallery = data?.event?.gallery;
  const photos = useMemo(() => {
    const list = [];
    const rememberPhoto = (src) => {
      if (src && !list.includes(src)) list.push(src);
    };
    // The banner fallback (/images/hero-welcome.jpg) is decoration, not a
    // photo of this event — deliberately NOT included in the lightbox.
    rememberPhoto(bannerSrc === '/images/hero-welcome.jpg' ? null : bannerSrc);
    (gallery || []).forEach(rememberPhoto);
    return list;
  }, [bannerSrc, gallery]);

  // Lightbox: scroll locks and arrows/escape work while it is open.
  useEffect(() => {
    if (lightbox === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      else if (e.key === 'ArrowRight') setLightbox((i) => (i + 1) % photos.length);
      else if (e.key === 'ArrowLeft') setLightbox((i) => (i - 1 + photos.length) % photos.length);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightbox, photos.length]);

  const relatedList = useMemo(() => data?.related || [], [data?.related]);

  if (loading) return <LoadingState label="Loading event…" />;
  if (error) {
    return (
      <div className="container-page py-16">
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { event, registeredCount, myRegistration } = data || {};
  if (!event) {
    return (
      <div className="container-page py-16">
        <ErrorState error={new Error('Event not found')} onRetry={refetch} />
      </div>
    );
  }
  // Banner comes ONLY from the Banner slot (2400×900), falling back to the
  // legacy `image`. It is always object-cover centred — the safe-centre
  // guidance in the admin form is what keeps text/logos visible on all screens.
  // NOTE: bannerSrc/photos/relatedList are already computed above (before the
  // guards) so hooks keep a stable call order on every render.

  const open = event.registrationState === 'open';
  const completed = event.computedStatus === 'completed';
  const registered = Boolean(myRegistration);
  // A contribution event takes no registrations: students give, they don't sign up.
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
      {/* banner: FIXED crop — object-cover centred, 16:9 on phones, 21:9 on
          desktop. Design at 2400x900 with text/logos in the centre 1600x600
          safe zone; outer edges may crop. Same composition every device. */}
      <div className="relative overflow-hidden bg-ink-900">
        <img
          src={bannerSrc}
          alt={event.title}
          className="aspect-[16/9] w-full object-cover object-center opacity-85 lg:aspect-[21/9]"
        />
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

            {/* Every photo the admin uploaded, listed in full. Thumbnails are
                cropped only for the grid's rhythm — tapping one opens the
                lightbox, where the original frame is shown complete. */}
            {photos.length > 0 && (
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold text-ink">
                  {photos.length > 1 ? 'Photos' : 'Photo'}
                </h2>
                <p className="mt-1.5 text-sm text-mauve">
                  Tap any photo to see the full frame — nothing is cropped.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {photos.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setLightbox(i)}
                      aria-label={`View photo ${i + 1} full size`}
                      className="group relative overflow-hidden border border-ink/10 bg-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
                    >
                      <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-ink-900/0 transition-colors duration-300 group-hover:bg-ink-900/20"
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}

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

            {relatedList.length > 0 && (
              <section className="mt-12">
                <h2 className="font-display text-xl font-bold text-ink">Related events</h2>
                <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedList.map((e) => (
                    <EventCard key={e._id} event={{ ...e, registeredCount: 0 }} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            {/* AAYANSH'26 — the contribution drive. Sits above registration because
                for this event, giving IS the way to take part. */}
            {event.donation?.enabled && (
              <div className="overflow-hidden border border-accent-200 bg-accent-50/50">
                <div className="bg-accent-600 px-6 py-3">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-white">
                    Contribution drive open
                  </p>
                </div>
                <div className="p-6">
                  <h2 className="font-display text-xl font-bold text-ink">
                    {event.donation.headline || 'Give what you can — money or materials.'}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink/70">
                    {event.donation.intro ||
                      'Contribute any amount online, or pledge stationery items for students who need them.'}
                  </p>

                  <div className="mt-5 space-y-2.5">
                    {event.donation.acceptsMoney !== false && (
                      <Button to={`/events/${slug}/donate`} variant="cta" size="lg" className="w-full">
                        <IndianRupee className="h-4 w-4" /> Contribute money
                      </Button>
                    )}
                    {event.donation.acceptsItems !== false && (
                      <Button to={`/events/${slug}/donate`} variant="outline" size="lg" className="w-full">
                        <Package className="h-4 w-4" /> {event.donation.itemsLabel || 'Contribute stationery'}
                      </Button>
                    )}
                    <Link
                      to={`/events/${slug}/donate/status`}
                      className="block pt-1 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-ink/50 underline decoration-ink/20 underline-offset-4 transition hover:text-accent-700 hover:decoration-accent-600"
                    >
                      Already contributed? Check your status or download a receipt
                    </Link>
                  </div>

                  <p className="mt-5 border-t border-accent-200 pt-4 text-[11px] leading-relaxed text-mauve">
                    Sign in with your MMMUT account to contribute — your pledge is tied to your sign-in, so nobody
                    can file one in your name. You will get a reference number, and the NSS team will message you on
                    WhatsApp with the collection details.
                  </p>
                </div>
              </div>
            )}

            {/* Registration is for attendance-based events only. On a contribution
                event people simply give — there is nothing to register for — so
                the entire card (and the "N registered" line) is hidden. The
                per-event "show registration button" toggle hides it too, for
                events where the date and time are fixed and sign-ups serve no
                purpose. */}
            {!isDonation && event.showRegistrationButton !== false && (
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

            {!isDonation && event.showRegistrationButton !== false && (
              <div className="rounded-2xl border border-lavender/50 bg-white p-5 text-xs leading-relaxed text-mauve">
                Registration closes before the event. Bring a college ID and report to the coordinator on arrival.
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* full-frame lightbox — the one place an uploaded photo is shown whole */}
      {lightbox !== null && photos.length > 0 && (
        <div
          className="fixed inset-0 z-[95] flex flex-col bg-ink-900/95 p-4 backdrop-blur-sm sm:p-8"
          onClick={(e) => e.target === e.currentTarget && setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Event photo ${lightbox + 1} of ${photos.length}`}
        >
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/60">
              {String(lightbox + 1).padStart(2, '0')}
              <span className="mx-2 text-white/30">/</span>
              {String(photos.length).padStart(2, '0')}
            </p>
            <button
              onClick={() => setLightbox(null)}
              aria-label="Close photo"
              className="grid h-10 w-10 place-items-center rounded border border-white/25 bg-white/[0.06] text-white transition-all duration-200 hover:border-white hover:bg-white hover:text-indigo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <img src={photos[lightbox]} alt="" className="max-h-full max-w-full object-contain" />
            {photos.length > 1 && (
              <>
                <button
                  onClick={() => setLightbox((i) => (i - 1 + photos.length) % photos.length)}
                  aria-label="Previous photo"
                  className="absolute left-0 grid h-11 w-11 place-items-center rounded border border-white/25 bg-white/[0.06] text-white backdrop-blur-[2px] transition-all duration-200 hover:border-white hover:bg-white hover:text-indigo sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setLightbox((i) => (i + 1) % photos.length)}
                  aria-label="Next photo"
                  className="absolute right-0 grid h-11 w-11 place-items-center rounded border border-white/25 bg-white/[0.06] text-white backdrop-blur-[2px] transition-all duration-200 hover:border-white hover:bg-white hover:text-indigo sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">
            Full frame · uncropped
          </p>
        </div>
      )}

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
