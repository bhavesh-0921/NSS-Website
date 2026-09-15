import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarClock, Download, HandHeart, IndianRupee, Package, PackageSearch, RefreshCcw, Search, Users } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import StatusPill from '../../components/ui/StatusPill';
import StatTile from '../../components/admin/StatTile';
import ContributionActions from '../../components/admin/ContributionActions';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { fmtDateTime, inr } from '../../lib/format';

function ContributionRow({ c, pickupSlots, onChanged }) {
  const [err, setErr] = useState(null);
  return (
    <tr>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={c.student?.name} src={c.student?.profilePhoto} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{c.student?.name}</p>
            <p className="text-xs text-mauve/70">{c.student?.email}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-mauve">
        {[c.student?.studentId, c.student?.branch].filter(Boolean).join(' · ') || '—'}
      </td>
      <td className="px-4 py-3 text-xs font-semibold text-ink/70">
        {c.type === 'monetary'
          ? `${inr(c.amount)} ${c.paymentStatus === 'paid' ? '· paid' : c.paymentStatus === 'pending' ? '· payment pending' : ''}`
          : c.type === 'volunteer'
            ? c.volunteerRole
            : `${c.quantity} × ${c.itemType}`}
        {c.type === 'physical' && (
          <p className="font-normal text-mauve/70">
            {c.deliveryMode === 'pickup' ? `Pickup${c.scheduledSlot ? ` · ${c.scheduledSlot}` : ''}` : `Drop-off · ${c.dropOffLocation}`}
          </p>
        )}
      </td>
      <td className="px-4 py-3"><StatusPill status={c.verificationStatus} /></td>
      <td className="px-4 py-3 text-xs text-mauve/70">{fmtDateTime(c.createdAt)}</td>
      <td className="px-4 py-3">
        {err ? <p className="max-w-[180px] text-right text-xs font-semibold text-red-600">{err}</p> : (
          <ContributionActions contribution={c} pickupSlots={pickupSlots} onChanged={onChanged} onError={setErr} />
        )}
      </td>
    </tr>
  );
}

export default function AdminCampaign() {
  const { slug = 'aayansh' } = useParams();
  const { data, loading, error, refetch } = useApi(() => adminApi.campaignOverview(slug), [slug]);
  const [tab, setTab] = useState('queue'); // queue | all | volunteers
  const [filters, setFilters] = useState({ type: 'all', verification: 'all', q: '' });
  const [refreshing, setRefreshing] = useState(false);

  const contributions = useApi(
    () => adminApi.contributions(`?campaign=${slug}&type=${filters.type}&verification=${filters.verification}${filters.q ? `&q=${encodeURIComponent(filters.q)}` : ''}`),
    [slug, filters.type, filters.verification, filters.q]
  );

  const stats = data?.stats || {};
  const campaign = data?.campaign;
  const pickupSlots = campaign?.configuration?.pickupSlots || [];
  const collectionQueue = data?.collectionQueue || [];
  const scheduled = data?.scheduled || [];
  const volunteerQueue = data?.volunteerQueue || [];

  const queueCount = data?.collectionQueue?.length || 0;
  const pendingVerify = useMemo(() => (contributions.data?.items || []).filter((c) => c.verificationStatus === 'pending').length, [contributions.data]);

  function refreshAll() {
    setRefreshing(true);
    refetch();
    contributions.refetch();
    setTimeout(() => setRefreshing(false), 600);
  }

  if (loading) return <LoadingState label="Loading campaign…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Campaign operations</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">{campaign?.name || 'Campaign'}</h1>
          <p className="mt-1 text-sm text-mauve">
            {campaign?.tagline} · {campaign?.startDate ? new Date(campaign.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''} – {campaign?.endDate ? new Date(campaign.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={refreshAll}>
            <RefreshCcw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          <Button href={`/api/admin/export/contributions?campaign=${slug}`} size="sm">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <StatTile icon={Users} label="Contributors" value={stats.contributors} />
        <StatTile icon={Package} tone="ink" label="Items pledged" value={stats.itemsCollected} />
        <StatTile icon={IndianRupee} tone="green" label="Funds raised" value={inr(stats.fundsRaised)} />
        <StatTile icon={HandHeart} tone="violet" label="Volunteers" value={stats.volunteerCount} />
        <StatTile icon={PackageSearch} tone="amber" label="Pending verification" value={stats.pendingVerification} />
        <StatTile icon={CalendarClock} tone="red" label="Pickups to schedule" value={queueCount} />
      </div>

      {/* tabs */}
      <div className="flex gap-1.5" role="tablist">
        {[
          { key: 'queue', label: `Collection queue (${queueCount})` },
          { key: 'all', label: `All contributions (${stats.contributions || contributions.data?.items?.length || 0})` },
          { key: 'volunteers', label: `Volunteers (${volunteerQueue.length})` },
        ].map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === t.key ? 'bg-ink-900 text-white' : 'bg-white text-mauve hover:bg-ink-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* collection queue */}
      {tab === 'queue' && (
        <div className="space-y-3">
          {collectionQueue.length === 0 && scheduled.length === 0 && (
            <div className="card p-10 text-center text-sm text-mauve/70">No pickup requests right now.</div>
          )}
          {collectionQueue.length > 0 && (
            <div className="card overflow-x-auto">
              <p className="border-b border-lavender/50 px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                Awaiting schedule
              </p>
              <table className="w-full min-w-[820px] text-sm">
                <tbody className="divide-y divide-lavender/50">
                  {collectionQueue.map((c) => (
                    <ContributionRow key={c._id} c={c} pickupSlots={pickupSlots} onChanged={refreshAll} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {scheduled.length > 0 && (
            <div className="card overflow-x-auto">
              <p className="border-b border-lavender/50 px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                Scheduled pickups
              </p>
              <table className="w-full min-w-[820px] text-sm">
                <tbody className="divide-y divide-lavender/50">
                  {scheduled.filter((c) => c.verificationStatus === 'pending').map((c) => (
                    <ContributionRow key={c._id} c={c} pickupSlots={pickupSlots} onChanged={refreshAll} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* volunteers */}
      {tab === 'volunteers' && (
        <div className="card overflow-x-auto">
          {volunteerQueue.length === 0 ? (
            <p className="p-10 text-center text-sm text-mauve/70">No volunteer sign-ups pending verification.</p>
          ) : (
            <table className="w-full min-w-[820px] text-sm">
              <tbody className="divide-y divide-lavender/50">
                {volunteerQueue.map((c) => (
                  <ContributionRow key={c._id} c={c} pickupSlots={[]} onChanged={refreshAll} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* all contributions */}
      {tab === 'all' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/70" />
              <span className="sr-only">Search contributions</span>
              <input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Search student…" className="input w-56 pl-10" />
            </label>
            <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className="input w-40" aria-label="Filter by type">
              <option value="all">All types</option>
              <option value="physical">Physical</option>
              <option value="monetary">Monetary</option>
              <option value="volunteer">Volunteer</option>
            </select>
            <select value={filters.verification} onChange={(e) => setFilters({ ...filters, verification: e.target.value })} className="input w-44" aria-label="Filter by verification">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
            <span className="text-xs font-semibold text-mauve/70">{pendingVerify} pending in this view</span>
          </div>

          {contributions.loading ? (
            <LoadingState label="Loading contributions…" />
          ) : contributions.error ? (
            <ErrorState error={contributions.error} onRetry={contributions.refetch} />
          ) : (contributions.data?.items || []).length === 0 ? (
            <div className="card p-10 text-center text-sm text-mauve/70">No contributions match these filters.</div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                    <th className="px-4 py-3.5">Student</th>
                    <th className="px-4 py-3.5">ID · Branch</th>
                    <th className="px-4 py-3.5">Contribution</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Registered</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lavender/50">
                  {(contributions.data?.items || []).map((c) => (
                    <ContributionRow key={c._id} c={c} pickupSlots={pickupSlots} onChanged={refreshAll} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-lavender/50 bg-white p-5 text-xs leading-relaxed text-mauve/70">
        Pipeline: <span className="font-semibold text-ink/70">schedule pickup → mark received → verify</span>. Verification awards
        impact points automatically and pays out any referral recognition. Every action lands in the audit trail — exports on
        the Reports page are generated from the same database of record.
      </div>
    </div>
  );
}
