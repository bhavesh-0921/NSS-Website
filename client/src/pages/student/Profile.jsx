import { useState } from 'react';
import { Award, BadgeCheck, Check, Pencil } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { studentApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import { Field, Input, Select } from '../../components/ui/Form';
import { ErrorState, LoadingState } from '../../components/ui/States';

const BRANCHES = ['Computer Science & Engineering', 'Electronics & Communication Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering', 'Information Technology', 'Other'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

const ACTION_LABELS = {
  event_participation: 'Events participated',
  blood_donation: 'Blood donations',
  campaign_contribution: 'Campaign contributions',
  campaign_volunteer: 'Campaign volunteering',
  influence: 'Influence actions (you inspired others)',
  manual: 'NSS recognition',
};

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { data, loading, error } = useApi(() => studentApi.achievements(), []);
  const [editing, setEditing] = useState(!user.studentId || !user.branch || !user.year);
  const [form, setForm] = useState({ name: user.name, studentId: user.studentId || '', branch: user.branch || '', year: user.year || '' });
  const [save, setSave] = useState({ busy: false, msg: null, error: null });

  const incomplete = !user.studentId || !user.branch || !user.year;

  async function handleSave(e) {
    e.preventDefault();
    setSave({ busy: true, msg: null, error: null });
    try {
      await updateProfile(form);
      setSave({ busy: false, msg: 'Profile updated.', error: null });
      setEditing(false);
    } catch (err) {
      setSave({ busy: false, msg: null, error: err.message });
    }
  }

  return (
    <div className="max-w-4xl space-y-8">
      {incomplete && !editing && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm font-semibold text-amber-800">Your profile is incomplete — organisers need your student ID, branch and year to verify attendance.</p>
          <Button size="sm" onClick={() => setEditing(true)}>Complete now</Button>
        </div>
      )}

      {/* service record header */}
      <div className="card overflow-hidden">
        <div className="bg-ink-900 px-7 py-6 text-white">
          <div className="flex flex-wrap items-center gap-5">
            <Avatar name={user.name} src={user.profilePhoto} size="xl" className="ring-4 ring-white/15" />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-2xl font-bold sm:text-3xl">{user.name}</h1>
              <p className="mt-1 text-sm text-white/60">
                {[user.studentId, user.branch, user.year].filter(Boolean).join(' · ') || user.email}
              </p>
              <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-accent-400">
                {user.role} · service record
              </p>
            </div>
            <Button variant="outline-light" size="sm" onClick={() => setEditing((v) => !v)}>
              <Pencil className="h-3.5 w-3.5" /> {editing ? 'Close' : 'Edit'}
            </Button>
          </div>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="grid gap-4 border-b border-lavender/50 bg-ink-50/60 p-6 sm:grid-cols-2">
            <Field label="Full name" required>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Student ID">
              <Input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} placeholder="e.g. 2301318" />
            </Field>
            <Field label="Branch">
              <Select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
                <option value="">Choose…</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </Select>
            </Field>
            <Field label="Year">
              <Select value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                <option value="">Choose…</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </Field>
            {save.msg && <p className="text-xs font-semibold text-emerald-600 sm:col-span-2">{save.msg}</p>}
            {save.error && <p className="text-xs font-semibold text-red-600 sm:col-span-2">{save.error}</p>}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={save.busy}>{save.busy ? 'Saving…' : 'Save profile'}</Button>
            </div>
          </form>
        )}

        {loading ? (
          <LoadingState className="py-10" />
        ) : error ? (
          <ErrorState error={error} className="m-6" />
        ) : (
          <>
            <div className="grid grid-cols-2 divide-x divide-lavender/50 border-b border-lavender/50 sm:grid-cols-4">
              {[
                ['Impact points', data.summary.totalPoints],
                ['Verified activities', data.summary.totalActivities],
                ['Campaigns', data.summary.campaigns],
                ['Blood donations', data.summary.bloodDonations],
              ].map(([label, value]) => (
                <div key={label} className="p-5 text-center">
                  <p className="font-display text-2xl font-bold text-accent-600">{value}</p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-mauve/70">{label}</p>
                </div>
              ))}
            </div>

            <div className="p-6">
              <p className="eyebrow">Breakdown of verified actions</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {(data.summary.breakdown || []).length === 0 && (
                  <li className="text-sm text-mauve/70">No verified actions yet — they appear after organisers verify your participation.</li>
                )}
                {(data.summary.breakdown || []).map((b) => (
                  <li key={b.actionType} className="flex items-center justify-between gap-3 rounded-xl bg-ink-50 px-4 py-2.5 text-sm">
                    <span className="font-semibold text-ink">{ACTION_LABELS[b.actionType] || b.actionType}</span>
                    <span className="font-mono text-xs text-mauve">
                      ×{b.count} · <span className="font-bold text-accent-700">{b.points} pts</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      {/* recognition */}
      <section>
        <h2 className="font-display text-lg font-bold text-ink">Recognition</h2>
        {loading ? null : error ? null : (data?.recognitions || []).length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-lavender p-6 text-sm text-mauve/70">
            No recognition issued yet. NSS awards titles and certificates for outstanding verified service.
          </p>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {(data?.recognitions || []).map((r) => (
              <div key={r._id} className="card flex gap-4 p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-chip">
                  {r.type === 'milestone' ? <BadgeCheck className="h-5 w-5" /> : <Award className="h-5 w-5" />}
                </span>
                <div>
                  <p className="font-display text-base font-bold leading-snug text-ink">{r.title}</p>
                  {r.description && <p className="mt-1 text-sm leading-relaxed text-mauve">{r.description}</p>}
                  <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-mauve/70">
                    {r.issuedBy} · {new Date(r.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* milestones */}
      {data && !error && (
        <section>
          <h2 className="font-display text-lg font-bold text-ink">Milestones</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(data.milestones || []).map((m) => (
              <div key={m.title} className={`flex items-center gap-4 rounded-2xl border p-4 ${m.achieved ? 'border-emerald-200 bg-emerald-50/60' : 'border-lavender/50 bg-white'}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${m.achieved ? 'bg-emerald-500 text-white' : 'bg-ink-50 text-mauve/70'}`}>
                  {m.achieved ? <Check className="h-4 w-4" strokeWidth={3} /> : <span className="font-mono text-[10px] font-bold">{m.points}</span>}
                </span>
                <div>
                  <p className={`font-display text-sm font-bold ${m.achieved ? 'text-ink' : 'text-mauve/70'}`}>{m.title}</p>
                  <p className="text-xs text-mauve/70">{m.points} points · {m.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
