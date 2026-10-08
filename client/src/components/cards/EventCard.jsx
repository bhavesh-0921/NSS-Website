import { Link } from 'react-router-dom';
import { dateRange } from '../../lib/format';
import { cardImageFor } from '../../lib/eventImages';

/**
 * Directory card: fixed 16:10 tile fed ONLY by the Card slot
 * (Admin → 1200 × 750 px). One crop, every device, no surprises.
 */
export default function EventCard({ event }) {
  const open = event.registrationState === 'open' && event.showRegistrationButton !== false;
  const completed = event.computedStatus === 'completed';
  const ongoing = event.computedStatus === 'ongoing';
  // Donation drives (and events with the registration button toggled off) take
  // no sign-ups — the pill must not promise "Registration open" there.
  const registrationHidden = Boolean(event.donation?.enabled) || event.showRegistrationButton === false;

  return (
    <Link
      to={`/events/${event.slug}`}
      className="group flex flex-col border border-ink/10 bg-white transition-colors duration-300 hover:border-ink/35"
    >
      <div className="relative overflow-hidden border-b border-ink/10">
        <img
          src={cardImageFor(event)}
          alt={event.title}
          loading="lazy"
          className="aspect-[16/10] w-full object-cover object-center opacity-95 transition-transform duration-[2500ms] ease-out group-hover:scale-[1.05]"
        />
        {ongoing && (
          <span className="absolute left-0 top-0 bg-accent-600 px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-white">
            Live now
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-accent-600">
          {dateRange(event.startDate, event.endDate)} · {event.category}
        </p>
        <h3 className="mt-3 font-display text-xl font-medium leading-snug text-ink transition-colors group-hover:text-accent-700">
          {event.title}
        </h3>
        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink/55">{event.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink/10 pt-4 text-xs text-mauve">
          <span className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-ink/45">
            {event.location}
          </span>
          <span className="shrink-0 font-mono text-[10px] tracking-[0.14em] text-ink/45">
            {event.registeredCount || 0}
            {event.capacity > 0 ? `/${event.capacity}` : ''} in
          </span>
        </div>

        <p className="mt-4 font-mono text-[10px] font-medium uppercase tracking-[0.18em]">
          {completed ? (
            <span className="text-ink/40">Completed · view report</span>
          ) : open ? (
            <span className="text-emerald-800">Registration open →</span>
          ) : registrationHidden ? (
            <span className="text-ink/40">No registration needed</span>
          ) : (
            <span className="text-ink/40">Registration closed</span>
          )}
        </p>
      </div>
    </Link>
  );
}
