import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSite } from '../../context/SiteContext';

/**
 * "05 — Get involved": plain rows with hairline dividers. No cards.
 */
export default function GetInvolved() {
  const site = useSite();
  return (
    <section className="border-t border-ink/10 bg-paper py-20 sm:py-28">
      <div className="container-page">
        <p className="eyebrow">Get involved</p>

        <div className="mt-8">
          {site.getInvolved.map((item) => (
            <Link
              key={item.title}
              to={item.to}
              className="group grid grid-cols-[1fr_auto] items-center gap-6 border-t border-ink/10 px-2 py-8 transition-colors last:border-b hover:bg-white sm:px-4"
            >
              <span>
                <span className="block font-display text-2xl font-medium text-ink sm:text-[1.7rem]">{item.title}</span>
                <span className="mt-2 block max-w-xl text-[15px] leading-relaxed text-ink/55">{item.text}</span>
              </span>
              <ArrowRight className="h-5 w-5 text-ink/30 transition-all duration-300 group-hover:translate-x-1.5 group-hover:text-accent-600" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
