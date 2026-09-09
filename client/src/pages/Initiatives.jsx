import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { campaignApi } from '../api/endpoints';
import CampaignCard from '../components/cards/CampaignCard';
import { ErrorState, LoadingState } from '../components/ui/States';

export default function Initiatives() {
  const { data, loading, error, refetch } = useApi(() => campaignApi.list(), []);
  const items = data?.items || [];

  return (
    <>
      <header className="border-b border-ink/10 bg-paper py-20 sm:py-24">
        <div className="container-page max-w-3xl">
          <p className="eyebrow">Major initiatives</p>
          <h1 className="mt-6 font-display text-4xl font-medium leading-[1.1] sm:text-5xl">
            Campaigns that define our year.
          </h1>
          <p className="mt-4 text-[15px] leading-[1.85] text-ink/65">
            Every NSS campaign runs end-to-end on this platform — the same engine powers registrations,
            contributions, collections, verification and reporting. AAYANSH 2026 is live now; PARARTH and
            GOONJ return on the same engine later in the year.
          </p>
        </div>
      </header>

      <div className="bg-paper py-14">
        <div className="container-page">
          {loading && <LoadingState label="Loading initiatives…" />}
          {error && <ErrorState error={error} onRetry={refetch} />}
          {!loading && !error && items.length === 0 && (
            <p className="border border-dashed border-ink/15 p-12 text-center text-sm text-ink/45">
              No campaigns are open at the moment.
            </p>
          )}
          {!loading && !error && items.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((c) => (
                <CampaignCard key={c.slug} campaign={c} />
              ))}
            </div>
          )}

          <p className="mt-12 border-t border-ink/10 pt-6 text-sm leading-relaxed text-ink/50">
            <span className="font-semibold text-ink">Coming later this year:</span> the Social Internship module — an
            80-hour internship registry with NGO verification, viva scheduling and completion records. The architecture
            is already in place; see{' '}
            <Link to="/about" className="font-medium text-accent-700 underline decoration-accent-600/30 underline-offset-4 hover:decoration-accent-600">
              About the cell
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
