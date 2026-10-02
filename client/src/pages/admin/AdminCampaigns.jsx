import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderHeart, Plus } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { Field, Input, Textarea } from '../../components/ui/Form';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { dateRange } from '../../lib/format';

const EMPTY = { name: '', slug: '', tagline: '', cause: '', image: '', startDate: '', endDate: '' };
const toLocal = (d) => { if (!d) return ''; const t = new Date(d); const p = (n) => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}T${p(t.getHours())}:${p(t.getMinutes())}`; };

export default function AdminCampaigns() {
  const { data, loading, error, refetch } = useApi(() => adminApi.campaigns(), []);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [save, setSave] = useState({ busy: false, error: null });
  if (loading) return <LoadingState label="Loading campaigns…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  async function submit(e) {
    e.preventDefault();
    setSave({ busy: true, error: null });
    const payload = {
      name: form.name, slug: form.slug || undefined, tagline: form.tagline, cause: form.cause,
      image: form.image, startDate: new Date(form.startDate).toISOString(), endDate: new Date(form.endDate).toISOString(),
    };
    try {
      if (editing) await adminApi.updateCampaign(editing._id, payload);
      else await adminApi.createCampaign(payload);
      setForm(null); setEditing(null); refetch();
    } catch (err) { setSave({ busy: false, error: err.message }); return; }
    setSave({ busy: false, error: null });
  }

  function edit(c) {
    setEditing(c);
    setForm({ name: c.name, slug: c.slug, tagline: c.tagline || '', cause: c.cause || '', image: c.image || '', startDate: toLocal(c.startDate), endDate: toLocal(c.endDate) });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Campaigns</h1>
          <p className="mt-1 text-sm text-mauve">One engine, many instances — each campaign gets its own lander, registration flow and reporting.</p>
        </div>
        <Button onClick={() => { setEditing(null); setForm(EMPTY); }}><Plus className="h-4 w-4" /> New campaign</Button>
      </div>
      {data.items.length === 0 ? (
        <EmptyState icon={FolderHeart} title="No campaigns yet" text="Create a campaign to open the initiatives engine." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                <th className="px-5 py-3.5">Campaign</th>
                <th className="px-4 py-3.5">Dates</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender/50">
              {data.items.map((c) => (
                <tr key={c._id}>
                  <td className="px-5 py-3.5"><p className="font-semibold text-ink">{c.name}</p><p className="text-xs text-mauve/70">/{c.slug}</p></td>
                  <td className="px-4 py-3.5 text-xs text-mauve">{dateRange(c.startDate, c.endDate)}</td>
                  <td className="px-4 py-3.5"><span className="rounded-full bg-ink-50 px-2.5 py-1 text-[11px] font-bold capitalize text-ink/70">{c.computedStatus}</span></td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <Link to={`/admin/campaigns/${c.slug}`} className="rounded-full bg-accent-50 px-3 py-1.5 text-xs font-bold text-accent-700 hover:bg-accent-100">Manage</Link>
                      <button onClick={() => edit(c)} className="rounded-full bg-ink-50 px-3 py-1.5 text-xs font-bold text-ink hover:bg-lavender/40">Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && (
        <form onSubmit={submit} className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-ink">{editing ? `Edit ${editing.name}` : 'New campaign'}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Slug (optional)"><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></Field>
            <Field label="Starts" required><Input type="datetime-local" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
            <Field label="Ends" required><Input type="datetime-local" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
          </div>
          <Field label="Tagline"><Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></Field>
          <Field label="Cause"><Textarea rows={3} value={form.cause} onChange={(e) => setForm({ ...form, cause: e.target.value })} /></Field>
          <ImageUploadField label="Banner" value={form.image} onChange={(url) => setForm({ ...form, image: url })} aspect="aspect-[16/9]" />
          {save.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{save.error}</p>}
          <div className="flex gap-3">
            <Button type="submit" disabled={save.busy}>{save.busy ? 'Saving…' : editing ? 'Save changes' : 'Create campaign'}</Button>
            <Button type="button" variant="outline" onClick={() => { setForm(null); setEditing(null); }}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
