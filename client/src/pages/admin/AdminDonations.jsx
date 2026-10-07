import { useState } from 'react';
import { Search, Download, HandHeart, MessageCircle, Package } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import StatusPill from '../../components/ui/StatusPill';
import StatTile from '../../components/admin/StatTile';
import DonationActions from '../../components/admin/DonationActions';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { fmtDateTime, inr } from '../../lib/format';
import { prettyMobile } from '../../lib/whatsapp';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'submitted', label: 'Awaiting review' },
  { key: 'allotted', label: 'Slotted' },
  { key: 'received', label: 'Received' },
  { key: 'rejected', label: 'Rejected' },
];

/**
 * The donation desk. Everything the cell needs to run AAYANSH'26 by hand:
 * who pledged what, allot a slot, send the reminder, mark it received.
 */
export default function AdminDonations() {
  const [filters, setFilters] = useState({ event: 'all', type: 'all', status: 'all', q: '' });
  const [err, setErr] = useState(null);

  const query = `?event=${filters.event}&type=${filters.type}&status=${filters.status}${
    filters.q ? `&q=${encodeURIComponent(filters.q)}` : ''
  }`;
  const { data, loading, error, refetch } = useApi(() => adminApi.donations(query), [query]);
  const { data: events } = useApi(() => adminApi.events(), []);

  // the selected event's donation config supplies the quick-pick places/windows
  const activeEvents = (events?.items || []).filter((e) => e.donation?.enabled);
  const selected = activeEvents.find((e) => e.slug === filters.event);
  const places = selected?.donation?.collectionPlaces || [];
  const windows = selected?.donation?.collectionWindows || [];

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Contributions</h1>
          <p className="mt-1 text-sm text-mauve">
            Every pledge to the AAYANSH&rsquo;26 drive. Allot a collection slot, send the WhatsApp reminder, then mark
            it received.
          </p>
        </div>
        <a
          href={`/api/admin/export/donations?campaign=${filters.event}`}
          className="rounded-full border border-ink/20 px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink transition hover:border-ink"
        >
          <Download className="mr-1.5 inline h-3.5 w-3.5" /> Export CSV
        </a>
      </div>

      {/* headline numbers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total pledges" value={String(stats.total || 0)} icon={HandHeart} />
        <StatTile label="Funds received" value={inr(stats.fundsRaised || 0)} />
        <StatTile label="Awaiting action" value={String((stats.submitted || 0) + (stats.allotted || 0))} />
        <StatTile label="Items collected" value={String(stats.itemsReceived || 0)} icon={Package} />
      </div>

      {/* filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5 rounded border border-lavender bg-white p-1.5">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setFilters({ ...filters, status: t.key })}
              className={`rounded px-3.5 py-2 text-xs font-semibold transition ${
                filters.status === t.key ? 'bg-ink-900 text-white' : 'text-mauve hover:bg-ink-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/70" />
          <span className="sr-only">Search pledges</span>
          <input
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="Reference, name, roll no, mobile…"
            className="input w-64 pl-10"
          />
        </label>

        {activeEvents.length > 0 && (
          <select
            value={filters.event}
            onChange={(e) => setFilters({ ...filters, event: e.target.value })}
            className="input w-52"
            aria-label="Event"
          >
            <option value="all">All contribution events</option>
            {activeEvents.map((e) => (
              <option key={e.slug} value={e.slug}>{e.title}</option>
            ))}
          </select>
        )}

        <select
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          className="input w-40"
          aria-label="Type"
        >
          <option value="all">All types</option>
          <option value="monetary">Monetary</option>
          <option value="items">Stationery</option>
        </select>
      </div>

      {loading && <LoadingState label="Loading contributions…" />}
      {error && <ErrorState error={error} onRetry={refetch} />}

      {!loading && !error && (data.items || []).length === 0 && (
        <EmptyState
          icon={HandHeart}
          title="No pledges match"
          text="Once students start contributing they will appear here, newest first."
        />
      )}

      {/* the working list */}
      {!loading && !error && (data.items || []).length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[1080px] text-sm">
            <thead>
              <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                <th className="px-4 py-3.5">Donor</th>
                <th className="px-4 py-3.5">Pledge</th>
                <th className="px-4 py-3.5">Volunteer</th>
                <th className="px-4 py-3.5">Collection slot</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender/50">
              {data.items.map((d) => (
                <DonationRow key={d._id} d={d} places={places} windows={windows} onChanged={refetch} onError={setErr} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {err && <p className="rounded bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{err}</p>}

      <p className="rounded-2xl border border-lavender/50 bg-white p-5 text-xs leading-relaxed text-mauve/70">
        Pipeline:{' '}
        <span className="font-semibold text-ink/70">awaiting review → allot slot → send reminder → mark received</span>.
        Items must have a slot before they can be marked received. Every action is written to the audit trail, and the CSV
        export carries the volunteer credits so the cell can thank everyone who took part.
      </p>
    </div>
  );
}

function DonationRow({ d, places, windows, onChanged, onError }) {
  const [rowErr, setRowErr] = useState(null);
  const reminded = Boolean(d.reminder?.sentAt);
  const slot = d.allotment?.date
    ? `${fmtDateTime(d.allotment.date).split(',')[0]} · ${d.allotment.time} · ${d.allotment.place}`
    : null;

  return (
    <tr>
      <td className="px-4 py-3">
        <p className="font-semibold text-ink">{d.donor?.name}</p>
        <p className="text-xs text-mauve/70">
          {d.donor?.rollNo} · {d.donor?.branch}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-mauve/60">{prettyMobile(d.donor?.mobile)}</p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-accent-700">{d.reference}</p>
      </td>

      <td className="px-4 py-3">
        {d.type === 'monetary' ? (
          <>
            <p className="tnum font-semibold text-ink">{inr(d.amount)}</p>
            <div className="mt-1">
              <StatusPill status={d.payment?.status === 'paid' ? 'paid' : d.payment?.status === 'failed' ? 'failed' : 'pending'} />
            </div>
          </>
        ) : (
          <>
            <p className="max-w-[220px] text-xs leading-relaxed text-ink/75">{d.itemsText}</p>
            {d.itemCount ? <p className="mt-1 text-xs text-mauve">{d.itemCount} items</p> : null}
            {d.image && (
              <a
                href={d.image}
                target="_blank"
                rel="noreferrer"
                title="Open the donor's photo full size"
                className="mt-2 inline-block border border-ink/10 bg-ink-50 transition hover:border-indigo"
              >
                <img src={d.image} alt="Photo of the contributed items" className="h-14 w-20 object-contain" />
              </a>
            )}
          </>
        )}
      </td>

      <td className="px-4 py-3">
        {d.volunteer?.name ? (
          <>
            <p className="text-xs font-semibold text-ink">{d.volunteer.name}</p>
            <p className="text-xs text-mauve/70">
              {d.volunteer.rollNo} · {d.volunteer.branch}
            </p>
          </>
        ) : (
          <span className="text-xs text-mauve/40">—</span>
        )}
      </td>

      <td className="px-4 py-3">
        {slot ? (
          <>
            <p className="max-w-[220px] text-xs text-ink/75">{slot}</p>
            <p className={`mt-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider ${
              reminded ? 'text-emerald-700' : 'text-accent-700'
            }`}>
              <MessageCircle className="h-3 w-3" />
              {reminded ? 'Reminder sent' : 'Reminder pending'}
            </p>
          </>
        ) : (
          <span className="text-xs text-mauve/40">Not allotted</span>
        )}
      </td>

      <td className="px-4 py-3">
        <StatusPill status={d.status} />
        <p className="mt-1 text-[11px] text-mauve/70">{fmtDateTime(d.createdAt)}</p>
      </td>

      <td className="px-4 py-3">
        {rowErr ? (
          <p className="max-w-[190px] text-right text-xs font-semibold text-red-600">{rowErr}</p>
        ) : (
          <DonationActions
            donation={d}
            places={places}
            windows={windows}
            onChanged={onChanged}
            onError={setRowErr}
          />
        )}
      </td>
    </tr>
  );
}