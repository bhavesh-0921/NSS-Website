import useApi from '../../hooks/useApi';
import { publicApi } from '../../api/endpoints';
import { ErrorState, Skeleton } from '../ui/States';
import CountUp from '../ui/CountUp';
import Reveal from '../ui/Reveal';

function fmtStat(n) {
  if (n === null || n === undefined) return '—';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return Number(n).toLocaleString('en-IN');
}

const CARDS = [
  { key: 'studentsEngaged', label: 'Student volunteers' },
  { key: 'eventsConducted', label: 'Events conducted' },
  { key: 'peopleReached', label: 'People reached' },
  { key: 'contributionsVerified', label: 'Verified contributions' },
];

/**
 * Deep-indigo band: big display numerals with flame accents,
 * separated by soft hairlines.
 */
export default function ImpactNumbers() {
  const { data, loading, error, refetch } = useApi(() => publicApi.stats(), []);
  // Backend is the source of truth (live counts + verified overrides).
  const stats = data?.stats || {};

  return (
    <section id="impact" className="bg-indigo py-16 sm:py-20">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.3em] text-accent-300">Impact, in numbers</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/40">
            Maintained by the NSS core team · verified figures
          </p>
        </div>

        {loading && (
          <div className="mt-14 grid grid-cols-2 gap-8 lg:grid-cols-4">
            {CARDS.map((c) => (
              <div key={c.key}>
                <Skeleton className="h-14 w-32 !bg-indigo-600/60" />
                <Skeleton className="mt-4 h-3 w-24 !bg-indigo-600/60" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-14">
            <ErrorState error={error} onRetry={refetch} />
          </div>
        )}

        {!loading && !error && (
          <dl className="mt-14 grid grid-cols-2 gap-y-12 lg:grid-cols-4">
            {CARDS.map((c, i) => (
              <Reveal
                key={c.key}
                as="div"
                delay={i * 120}
                className={`${i > 0 ? 'lg:border-l lg:border-paper/15 lg:pl-10' : ''} ${i % 2 === 1 ? 'border-l border-paper/15 pl-6 lg:pl-10' : ''}`}
              >
                <dd className="font-display text-5xl font-bold leading-none text-paper lg:text-[4rem]">
                  <CountUp value={stats[c.key]} format={fmtStat} />
                  <span className="text-accent">+</span>
                </dd>
                <dt className="mt-4 font-mono text-[10px] font-medium uppercase tracking-[0.25em] text-lavender/80">
                  {c.label}
                </dt>
              </Reveal>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
