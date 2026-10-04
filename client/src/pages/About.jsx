import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, HandHeart, HeartPulse, Leaf, ShieldAlert, Users } from 'lucide-react';
import useApi from '../hooks/useApi';
import { publicApi } from '../api/endpoints';
import { useSite } from '../context/SiteContext';
import { Eyebrow } from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { ErrorState, LoadingState } from '../components/ui/States';

const CELLS = [
  { icon: BookOpen, name: 'Education', text: 'Shiksha evening classes, digital literacy workshops and school support.' },
  { icon: HeartPulse, name: 'Health', text: 'Blood donation camps, health check-ups and hygiene awareness.' },
  { icon: Leaf, name: 'Environment', text: 'Plantation drives, plastic-free pledges and sustainability projects.' },
  { icon: ShieldAlert, name: 'Awareness', text: 'De-addiction rallies, road safety and social issue campaigns.' },
  { icon: Users, name: 'Community Development', text: 'Adopted-village programmes and rural development initiatives.' },
  { icon: HandHeart, name: 'Disaster Management', text: 'Preparedness training and relief operations with district authorities.' },
];

const ACTION_LABELS = {
  event_participation: 'Verified event participation',
  blood_donation: 'Blood donation (verified at camp)',
  campaign_contribution: 'Verified campaign contribution',
  campaign_volunteer: 'Campaign volunteering',
};

export default function About() {
  const site = useSite();

  return (
    <>
      <header className="border-b border-ink/10 bg-paper py-20 sm:py-24">
        <div className="container-page max-w-3xl">
          <Eyebrow>About the cell</Eyebrow>
          <h1 className="mt-6 font-display text-4xl font-medium leading-[1.1] sm:text-5xl">
            {site.about.statement}
          </h1>
        </div>
      </header>

      <div className="bg-paper py-16">
        <div className="container-page space-y-20">
          <section className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {site.about.paragraphs.map((p) => (
                <p key={p.slice(0, 24)} className="mt-5 text-[15px] leading-[1.85] text-ink/70 first:mt-0">
                  {p}
                </p>
              ))}
            </div>
            <figure className="lg:col-span-5">
              <div className="border-l-2 border-accent-600 pl-6">
                <blockquote className="font-display text-3xl font-normal italic leading-[1.3] text-ink">
                  â€œ{site.motto}â€
                </blockquote>
                <figcaption className="mt-4 font-mono text-[10px] font-medium uppercase tracking-[0.25em] text-ink/45">
                  {site.about.mottoLabel}
                </figcaption>
                <p className="mt-5 text-sm leading-relaxed text-ink/60">{site.about.mottoText}</p>
              </div>
            </figure>
          </section>

          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-3xl font-medium text-ink">The six wings</h2>
              <p className="max-w-sm text-sm leading-relaxed text-ink/55">
                Every volunteer picks a focus area at orientation â€” each wing runs its own programmes through the year.
              </p>
            </div>
            <div className="mt-8 border-t border-ink/10">
              {CELLS.map((c, i) => (
                <div key={c.name} className="grid grid-cols-[auto_1fr] items-start gap-6 border-b border-ink/10 py-6 sm:grid-cols-[auto_240px_1fr]">
                  <span className="pt-1 font-mono text-[11px] tracking-[0.2em] text-accent-600">0{i + 1}</span>
                  <h3 className="flex items-center gap-2.5 font-display text-lg font-medium text-ink">
                    <c.icon className="h-4 w-4 text-ink/40" strokeWidth={1.75} /> {c.name}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink/55">{c.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-ink/10 bg-white p-8 sm:p-12">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Eyebrow>Recognition for service</Eyebrow>
                <h2 className="mt-4 font-display text-3xl font-medium text-ink">How we record your service</h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/60">
                  Every activity on this platform is recorded against your account once an organiser has{' '}
                  <span className="font-semibold text-ink">verified it in person</span> â€” attendance marked on the day,
                  materials handed over at the collection desk, or a donation confirmed by the payment gateway.
                </p>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/60">
                  There is no score and no ranking. Service is recognised in the form the cell decides â€” a certificate,
                  a title, or a mention in the annual report â€” never as a number on a leaderboard.
                </p>
              </div>
              <GraduationCap className="h-8 w-8 text-ink/15" strokeWidth={1.5} />
            </div>

            <ul className="mt-8 border-t border-ink/10">
              {[
                ['Events', 'You register online, show your college ID on the day, and the coordinator marks your attendance.'],
                ['Donations', 'Money is confirmed by the payment gateway. Stationery items are counted at the collection desk when you hand them over.'],
                ['Campaigns', 'Volunteering and contributions are verified by the campaign coordinator before they count.'],
              ].map(([label, text]) => (
                <li key={label} className="border-b border-ink/10 py-3.5">
                  <p className="text-sm font-medium text-ink">{label}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/55">{text}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col items-start justify-between gap-6 rounded-xl bg-indigo p-10 text-paper sm:flex-row sm:items-center sm:p-12">
            <div>
              <h2 className="font-display text-3xl font-medium">Ready to serve?</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-paper/60">
                Sign in with your Google account, join an event, and start your verified record of service.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button to="/events" variant="cta" size="lg">Explore events</Button>
              <Button to="/login" variant="outline-light" size="lg">Student login</Button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
