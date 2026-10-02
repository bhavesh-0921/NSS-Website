import useApi from '../../hooks/useApi';
import { publicApi } from '../../api/endpoints';
import { HOMEPAGE_STATS } from '../../content/stats';
import { ErrorState, Skeleton } from '../ui/States';
import CountUp from '../ui/CountUp';
import Reveal from '../ui/Reveal';

function fmtStat(n) {
  if (n === null || n === undefined) return '—';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return Number(n).toLocaleString('en-IN');
}

// Hairlines between cells: two columns on phones, four from `lg`.
// The first cell of a row never gets a left rule.
function cellRules(i) {
  const startsMobileRow = i % 2 === 0;
  return `${startsMobileRow ? '' : 'border-l border-paper/15 pl-5 sm:pl-6'} ${
    i === 0 ? '' : 'lg:border-l lg:border-paper/15 lg:pl-8'
  }`;
}

/**
 * "Impact, in numbers" — deep-indigo band of display numerals separated by
 * hairlines. Values come from the platform database; the NSS team can pin
 * verified figures over the live counts in Admin → Site Content.
 */
export default function ImpactNumbers() {
  const { data, loading, error, refetch } = useApi(() => publicApi.stats(), []);
  const stats = data?.stats || {};

  return (
    <section id="impact" className="bg-indigo py-20 sm:py-24">
      <div className="container-page">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5 border-b border-paper/15 pb-6">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.3em] text-accent-300">
            Impact, in numbers
          </h2>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/40">
            Maintained by the NSS core team · verified figures
          </p>
        </div>

        {loading && (
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 pt-10 lg:grid-cols-4">
            {HOMEPAGE_STATS.map((c) => (
              <div key={c.key}>
                <Skeleton className="h-12 w-28 !bg-indigo-500/50" />
                <Skeleton className="mt-4 h-3 w-24 !bg-indigo-500/50" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="pt-10">
            <ErrorState error={error} onRetry={refetch} />
          </div>
        )}

        {!loading && !error && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-10 pt-10 lg:grid-cols-4">
            {HOMEPAGE_STATS.map((c, i) => {
              const value = stats[c.key];
              const isNumber = typeof value === 'number' && Number.isFinite(value);
              return (
                <Reveal key={c.key} as="div" delay={i * 110} className={`flex flex-col ${cellRules(i)}`}>
                  {/* `dt` before `dd` keeps the label/number pair correct for
                      screen readers; `order-*` puts the numeral on top */}
                  <dt className="order-2 mt-4 font-mono text-[10px] font-medium uppercase tracking-[0.25em] text-lavender/80">
                    {c.label}
                  </dt>
                  <dd className="order-1 font-display text-[2.5rem] font-bold leading-none text-paper tnum sm:text-5xl lg:text-[3.5rem]">
                    <CountUp value={isNumber ? value : null} format={fmtStat} />
                    {isNumber && (
                      <span aria-hidden="true" className="text-accent">
                        +
                      </span>
                    )}
                  </dd>
                </Reveal>
              );
            })}
          </dl>
        )}
      </div>
    </section>
  );
}
