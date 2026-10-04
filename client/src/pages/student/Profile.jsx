import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import { Field, Input, Select } from '../../components/ui/Form';

const BRANCHES = ['Computer Science & Engineering', 'Electronics & Communication Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering', 'Information Technology', 'Other'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

/**
 * The student's own details.
 *
 * This page used to also show an impact score, a points breakdown, milestones
 * and issued recognitions. That whole system is gone, so what remains is simply
 * the profile the organisers need to verify attendance.
 */
export default function Profile() {
  const { user, updateProfile } = useAuth();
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
      </div>
    </div>
  );
}
