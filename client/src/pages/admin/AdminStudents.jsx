import { useState } from 'react';
import { Search } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/ui/Avatar';
import { ErrorState, LoadingState } from '../../components/ui/States';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

// Mirrors `ROLES` in server/src/models/User.js — the server validates against its
// own copy, so the two must stay in step. `faculty` and `student` carry identical
// access; only the label differs.
const ROLES = ['student', 'faculty', 'admin'];

export default function AdminStudents() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const { data, loading, error, refetch } = useApi(() => adminApi.students(`?q=${encodeURIComponent(q)}`), [q]);
  const [err, setErr] = useState(null);
  const [pendingRole, setPendingRole] = useState(null);
  const [roleBusy, setRoleBusy] = useState(false);

  async function confirmRoleChange() {
    const { student, role } = pendingRole || {};
    if (!student) return;
    setRoleBusy(true);
    setErr(null);
    try {
      await adminApi.setRole(student._id, role);
      setPendingRole(null);
      refetch();
    } catch (e) {
      setErr(e.message);
      refetch();
    } finally {
      setRoleBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Students</h1>
          <p className="mt-1 text-sm text-mauve">
            Accounts are created by Google sign-in — never manually. Everyone who logs in appears here, newest first.{' '}
            {user.role !== 'admin' ? 'Role changes require an admin.' : 'Change any role from the dropdown in the Role column.'}
          </p>
        </div>
        <label className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/70" />
          <span className="sr-only">Search students</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / email / ID…" className="input w-64 pl-10" />
        </label>
      </div>

      {err && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{err}</p>}
      {loading && <LoadingState label="Loading students…" />}
      {error && <ErrorState error={error} onRetry={refetch} />}

      {!loading && !error && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                <th className="px-4 py-3.5">Student</th>
                <th className="px-4 py-3.5">ID · Branch · Year</th>
                <th className="px-4 py-3.5">Points</th>
                <th className="px-4 py-3.5">Activities</th>
                <th className="px-4 py-3.5">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender/50">
              {data.items.map((s) => (
                <tr key={s._id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={s.name} src={s.profilePhoto} size="sm" />
                      <div>
                        <p className="font-semibold text-ink">{s.name}</p>
                        <p className="text-xs text-mauve/70">{s.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-mauve">
                    {[s.studentId, s.branch, s.year].filter(Boolean).join(' · ') || '— profile incomplete —'}
                  </td>
                  <td className="px-4 py-3 font-mono text-sm font-bold text-accent-700">{s.totalPoints}</td>
                  <td className="px-4 py-3 font-mono text-xs text-mauve">{s.verifiedActivities}</td>
                  <td className="px-4 py-3">
                    <select
                      value={s.role}
                      onChange={(e) => s.role !== e.target.value && setPendingRole({ student: s, role: e.target.value })}
                      disabled={user.role !== 'admin' || s.email === user.email}
                      className="rounded-full border border-lavender bg-white px-3 py-1.5 text-xs font-bold text-ink disabled:opacity-60"
                      aria-label={`Role for ${s.name}`}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRole)}
        onClose={() => setPendingRole(null)}
        onConfirm={confirmRoleChange}
        busy={roleBusy}
        title="Change role"
        body={`Change ${pendingRole?.student?.name}'s role from ${pendingRole?.student?.role} to ${pendingRole?.role}? This changes what they can access on the platform.`}
        confirmLabel="Change role"
      />
    </div>
  );
}
