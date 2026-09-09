import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Avatar from '../../components/ui/Avatar';
import StatusPill from '../../components/ui/StatusPill';
import ContributionActions from '../../components/admin/ContributionActions';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { fmtDateTime, inr } from '../../lib/format';

export default function AdminContributions() {
  const [filters, setFilters] = useState({ campaign: 'all', type: 'all', verification: 'all', q: '' });
  const query = `?campaign=${filters.campaign}&type=${filters.type}&verification=${filters.verification}${filters.q ? `&q=${encodeURIComponent(filters.q)}` : ''}`;
  const { data, loading, error, refetch } = useApi(() => adminApi.contributions(query), [query]);
  const { data: campaigns } = useApi(() => adminApi.campaigns(), []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Contributions</h1>
        <p className="mt-1 text-sm text-mauve">Every contribution across all campaigns, with the full verification pipeline.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/70" />
          <span className="sr-only">Search</span>
          <input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Search student / email / ID…" className="input w-60 pl-10" />
        </label>
        <select value={filters.campaign} onChange={(e) => setFilters({ ...filters, campaign: e.target.value })} className="input w-48" aria-label="Campaign">
          <option value="all">All campaigns</option>
          {(campaigns?.items || []).map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className="input w-36" aria-label="Type">
          <option value="all">All types</option>
          <option value="physical">Physical</option>
          <option value="monetary">Monetary</option>
          <option value="volunteer">Volunteer</option>
        </select>
        <select value={filters.verification} onChange={(e) => setFilters({ ...filters, verification: e.target.value })} className="input w-40" aria-label="Verification">
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
        <Link to="/admin/reports" className="text-xs font-bold text-accent-700 hover:underline">Export CSV →</Link>
      </div>

      {loading && <LoadingState label="Loading contributions…" />}
      {error && <ErrorState error={error} onRetry={refetch} />}

      {!loading && !error && data.items.length === 0 && (
        <EmptyState title="No contributions match" text="Adjust the filters or wait for students to contribute." />
      )}

      {!loading && !error && data.items.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                <th className="px-4 py-3.5">Student</th>
                <th className="px-4 py-3.5">Campaign</th>
                <th className="px-4 py-3.5">Contribution</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Collection</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender/50">
              {data.items.map((c) => (
                <ContributionRow key={c._id} c={c} onChanged={refetch} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ContributionRow({ c, onChanged }) {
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
      <td className="px-4 py-3 text-xs font-semibold text-ink/70">{c.campaign?.name}</td>
      <td className="px-4 py-3 text-xs font-semibold text-ink/70">
        {c.type === 'monetary' ? inr(c.amount) : c.type === 'volunteer' ? c.volunteerRole : `${c.quantity} × ${c.itemType}`}
      </td>
      <td className="px-4 py-3">{c.type === 'monetary' ? <StatusPill status={c.paymentStatus} /> : <span className="text-xs text-mauve/50">—</span>}</td>
      <td className="px-4 py-3">{c.type === 'physical' ? <StatusPill status={c.collectionStatus} /> : <span className="text-xs text-mauve/50">—</span>}</td>
      <td className="px-4 py-3">
        <StatusPill status={c.verificationStatus} />
        <p className="mt-1 text-[11px] text-mauve/70">{fmtDateTime(c.createdAt)}</p>
      </td>
      <td className="px-4 py-3">
        {err ? <p className="max-w-[170px] text-right text-xs font-semibold text-red-600">{err}</p> : (
          <ContributionActions contribution={c} pickupSlots={[]} onChanged={onChanged} onError={setErr} />
        )}
      </td>
    </tr>
  );
}
