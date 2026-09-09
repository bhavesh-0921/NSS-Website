import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const STATUS = {
  active: { label: 'Live now', cls: 'bg-accent-600 text-white' },
  upcoming: { label: 'Announced', cls: 'bg-ink text-paper' },
  completed: { label: 'Completed', cls: 'bg-ink/70 text-paper' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-800 text-white' },
};

/**
 * Campaign card: full-bleed photograph, ink scrim, mono status flag,
 * serif title. Used on the Initiatives page.
 */
export default function CampaignCard({ campaign, large = false }) {
  const status = STATUS[campaign.computedStatus] || STATUS.upcoming;
  return (
    <Link
      to={`/campaigns/${campaign.slug}`}
      className={`group relative flex flex-col justify-end overflow-hidden bg-ink ${large ? 'min-h-[420px] lg:min-h-[520px]' : 'min-h-[300px]'}`}
    >
      <img
        src={campaign.image || '/images/hero-aayansh.jpg'}
        alt={campaign.name}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-[3000ms] ease-out group-hover:scale-[1.04] group-hover:opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />

      <span className={`absolute left-0 top-0 px-3 py-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.2em] ${status.cls}`}>
        {status.label}
      </span>

      <div className="relative p-6 sm:p-8">
        <h3 className={`font-display font-medium text-paper ${large ? 'text-4xl sm:text-5xl' : 'text-3xl'}`}>
          {campaign.name}
        </h3>
        <p className="mt-2 max-w-md font-display text-base italic text-paper/65">{campaign.tagline}</p>
        <span className="mt-6 inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-paper/80 transition-colors group-hover:text-accent-400">
          Open campaign <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
