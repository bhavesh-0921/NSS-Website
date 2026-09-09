import { useState } from 'react';
import { Award, Search } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { fmtDateTime } from '../../lib/format';

const TYPES = [
  { key: 'all', label: 'All actions' },
  { key: 'event_participation', label: 'Event participation' },
  { key: 'blood_donation', label: 'Blood donation' },
  { key: 'campaign_contribution', label: 'Campaign contribution' },
  { key: 'campaign_volunteer', label: 'Campaign volunteering' },
  { key: 'influence', label: 'Influence' },
];

export default function AdminImpact() {
  const [filters, setFilters] = useState({ actionType: 'all', q: '' });
  const { data, loading, error, refetch } = useApi(
    () => adminApi.impactRecords(`?actionType=${filters.actionType}${filters.q ? `&q=${encodeURIComponent(filters.q)}` : ''}`),
    [filters]
  );
  const { data: recData, refetch: refetchRec } = useApi(() => adminApi.recognitions(), []);
  const [form, setForm] = useState({ email: '', type: 'certificate', title: '', description: '' });
  const [save, setSave] = useState({ busy: false, msg: null, error: null });

  async function award(e) {
    e.preventDefault();
    setSave({ busy: true, msg: null, error: null });
    try {
      await adminApi.awardRecognition(form);
      setSave({ busy: false, msg: `Recognition awarded to ${form.email}.`, error: null });
      setForm({ email: '', type: 'certificate', title: '', description: '' });
      refetchRec();
    } catch (err) {
      setSave({ busy: false, msg: null, error: err.message });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Impact & Recognition</h1>
        <p className="mt-1 text-sm text-mauve">
          Every impact record traces to a verified action. Recognitions (certificates, titles) are awarded here.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/70" />
              <span className="sr-only">Search</span>
              <input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Search student…" className="input w-56 pl-10" />
            </label>
            <select value={filters.actionType} onChange={(e) => setFilters({ ...filters, actionType: e.target.value })} className="input w-52" aria-label="Action type">
              {TYPES.map((t) => (
                <option key={t.key} value={t.key}>{t.label}</option>
              ))}
            </select>
          </div>

          {loading && <LoadingState label="Loading impact records…" />}
          {error && <ErrorState error={error} onRetry={refetch} />}

          {!loading && !error && (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                    <th className="px-4 py-3.5">Student</th>
                    <th className="px-4 py-3.5">Action</th>
                    <th className="px-4 py-3.5">Points</th>
                    <th className="px-4 py-3.5">Verified</th>
                    <th className="px-4 py-3.5">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lavender/50">
                  {data.items.map((r) => (
                    <tr key={r._id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{r.student?.name}</p>
                        <p className="text-xs text-mauve/70">{r.student?.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[280px] truncate text-xs font-semibold text-ink/70">{r.title}</p>
                        <p className="text-[11px] text-mauve/70">{r.actionType}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-sm font-bold text-accent-700">+{r.points}</td>
                      <td className="px-4 py-3 text-xs text-mauve">{fmtDateTime(r.verifiedAt)}</td>
                      <td className="px-4 py-3 text-xs text-mauve/70">{String(r.verifiedBy || '').startsWith('admin:') ? 'admin' : r.verifiedBy}</td>
                    </tr>
                  ))}
                  {data.items.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-10 text-center text-sm text-mauve/70">No impact records match.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <form onSubmit={award} className="card space-y-4 p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-50 text-accent-600">
                <Award className="h-4 w-4" />
              </span>
              <h2 className="font-display text-base font-bold text-ink">Award recognition</h2>
            </div>
            <Field label="Student MMMUT email" required>
              <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="student@mmmut.ac.in" />
            </Field>
            <Field label="Type">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="certificate">Certificate</option>
                <option value="title">Title (e.g. Volunteer of the Month)</option>
                <option value="milestone">Milestone</option>
                <option value="shoutout">Shoutout</option>
              </Select>
            </Field>
            <Field label="Title" required>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Volunteer of the Month — Sep 2026" />
            </Field>
            <Field label="Description">
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            {save.msg && <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">{save.msg}</p>}
            {save.error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{save.error}</p>}
            <Button type="submit" disabled={save.busy} className="w-full">
              {save.busy ? 'Awarding…' : 'Award recognition'}
            </Button>
          </form>

          <div className="card p-6">
            <h2 className="font-display text-base font-bold text-ink">Recent recognitions</h2>
            <ul className="mt-3 space-y-3">
              {(recData?.items || []).slice(0, 6).map((r) => (
                <li key={r._id} className="text-sm">
                  <p className="font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-mauve/70">{r.student?.name} · {fmtDateTime(r.issuedAt)}</p>
                </li>
              ))}
              {(recData?.items || []).length === 0 && <li className="text-xs text-mauve/70">None yet.</li>}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
