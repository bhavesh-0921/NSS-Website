import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { campaignApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import Reveal from '../ui/Reveal';
import { ErrorState, Skeleton } from '../ui/States';
import { inr } from '../../lib/format';

const METHODS = [
  {
    n: '01',
    title: 'Contribute items',
    text: 'Stationery kits, story books, blankets, toys, sweets & dry rations. Request a hostel pickup or drop items at the NSS office desk.',
  },
  {
    n: '02',
    title: 'Contribute funds',
    text: 'Fund bulk purchases through the payment gateway. Every rupee is receipted — and every contribution earns the same recognition, whatever its size.',
  },
  {
    n: '03',
    title: 'Volunteer your time',
    text: 'Collection runs, sorting & packing, distribution teams, logistics and documentation. Verified hours, counted in your service record.',
  },
];

/**
 * AAYANSH flagship — light section with an indigo summary panel and
 * the three participation methods as a numbered card grid.
 */
export default function AayanshFeature() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(() => campaignApi.detail('aayansh'), []);
  // Backend is the source of truth. No stock fallback — an empty campaign means
  // the section stays hidden until AAYANSH is seeded/created.
  const campaign = data?.campaign || null;
  const stats = data?.publicStats || null;

  if (!loading && !error && !campaign) return null;

  return (
    <section id="aayansh" className="bg-paper py-24 sm:py-32">
      <div className="container-page">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="eyebrow">The flagship · live now</p>
          {campaign && (
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mauve">
              Closes {new Date(campaign.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          )}
        </div>

        {loading && (
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <Skeleton className="h-64 w-full" />
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          </div>
        )}

        {error && (
          <ErrorState error={error} onRetry={refetch} className="mt-8" />
        )}

        {!loading && !error && campaign && (
          <div className="mt-8 grid gap-12 lg:grid-cols-12">
            {/* summary panel */}
            <div className="relative overflow-hidden rounded-xl bg-indigo p-8 text-paper sm:p-10 lg:col-span-5">
              <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border-[22px] border-indigo-600/60" />
              <p className="relative font-mono text-[10px] uppercase tracking-[0.28em] text-lavender">Diwali donation drive</p>
              <h2 className="relative mt-4 font-display text-4xl font-bold leading-[1.05] sm:text-5xl">
                AAYANSH <span className="text-accent-300">2026</span>
              </h2>
              <p className="relative mt-4 text-[15px] leading-relaxed text-lavender">{campaign.tagline}</p>
              <p className="relative mt-5 text-[15px] leading-[1.8] text-paper/70">{campaign.cause}</p>

              {stats && (
                <dl className="relative mt-8 grid grid-cols-2 gap-y-6 border-t border-paper/15 pt-7">
                  {[
                    ['Contributors', stats.contributors],
                    ['Items pledged', stats.itemsCollected],
                    ['Funds raised', inr(stats.fundsRaised)],
                    ['Volunteers', stats.volunteers],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dd className="font-display text-2xl font-semibold text-paper">{value}</dd>
                      <dt className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-lavender/80">{label}</dt>
                    </div>
                  ))}
                </dl>
              )}

              <div className="relative mt-9 flex flex-wrap gap-3">
                <Button to="/campaigns/aayansh/register" variant="cta" size="lg">
                  {user ? 'Contribute now' : 'Sign in & contribute'}
                </Button>
                {user && (
                  <Button to="/campaigns/aayansh/status" variant="outline-light" size="lg">
                    My status
                  </Button>
                )}
              </div>
            </div>

            {/* the three methods */}
            <div className="lg:col-span-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-mauve">Three ways to participate</p>
              <div className="mt-4 grid gap-4">
                {METHODS.map((m, i) => (
                  <Reveal key={m.n} delay={i * 110}>
                    <Link
                      to="/campaigns/aayansh/register"
                      className="group flex items-start gap-6 rounded-xl border border-lavender/60 bg-white p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo/30 hover:shadow-lift"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-indigo-50 font-mono text-[11px] font-semibold tracking-wider text-indigo transition-colors group-hover:bg-indigo group-hover:text-white">
                        {m.n}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-xl font-semibold text-indigo">{m.title}</span>
                        <span className="mt-2 block text-sm leading-relaxed text-mauve">{m.text}</span>
                      </span>
                      <ArrowRight className="mt-1.5 h-4 w-4 shrink-0 text-lavender transition-all duration-300 group-hover:translate-x-1 group-hover:text-accent" />
                    </Link>
                  </Reveal>
                ))}
              </div>
              <p className="mt-6 font-mono text-[10px] uppercase leading-relaxed tracking-[0.18em] text-mauve">
                Login → register → contribute → verified by NSS → points on your record
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
