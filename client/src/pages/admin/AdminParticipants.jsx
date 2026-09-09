import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCheck, Search } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import StatusPill from '../../components/ui/StatusPill';
import { ErrorState, LoadingState } from '../../components/ui/States';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { dateRange, fmtDateTime } from '../../lib/format';

export default function AdminParticipants() {
  const { id } = useParams();
  const { data, loading, error, refetch } = useApi(() => adminApi.eventRegistrations(id), [id]);
  const [selected, setSelected] = useState(new Set());
  const [q, setQ] = useState('');
  const [bulk, setBulk] = useState({ busy: false, msg: null, error: null });
  const [rowErr, setRowErr] = useState(null);
  const [confirmBulk, setConfirmBulk] = useState(false);

  const event = data?.event;
  const regs = data?.items || [];
  const filtered = useMemo(
    () =>
      regs.filter((r) => {
        if (!q.trim()) return true;
        const hay = `${r.student?.name} ${r.student?.email} ${r.student?.studentId}`.toLowerCase();
        return hay.includes(q.trim().toLowerCase());
      }),
    [regs, q]
  );

  const verified = regs.filter((r) => r.verifiedAt).length;

  function toggle(email) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  }

  async function verifySelected() {
    const emails = [...selected];
    if (emails.length === 0) return;
    setBulk({ busy: true, msg: null, error: null });
    try {
      const r = await adminApi.bulkVerify(id, emails);
      setConfirmBulk(false);
      setBulk({ busy: false, msg: `Verified ${r.verified} · already verified ${r.alreadyVerified}${r.notRegistered.length ? ` · not registered: ${r.notRegistered.join(', ')}` : ''}`, error: null });
      setSelected(new Set());
      refetch();
    } catch (e) {
      setBulk({ busy: false, msg: null, error: e.message });
    }
  }

  async function verifyOne(reg) {
    setRowErr(null);
    try {
      await adminApi.updateRegistration(reg._id, { verify: true });
      refetch();
    } catch (e) {
      setRowErr(e.message);
    }
  }

  if (loading) return <LoadingState label="Loading participants…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <Link to="/admin/events" className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Events
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{event?.title}</h1>
          <p className="mt-1 text-sm text-mauve">
            {dateRange(event?.startDate, event?.endDate)} · {event?.category} · {verified}/{regs.length} verified
          </p>
        </div>
        <label className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/70" />
          <span className="sr-only">Search participants</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / email / ID…" className="input w-64 pl-10" />
        </label>
      </div>

      {regs.length === 0 ? (
        <div className="card p-10 text-center text-sm text-mauve/70">
          No registrations yet. Students register themselves from the public event page.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-ink/70">
              <input
                type="checkbox"
                className="h-4 w-4 accent-accent-600"
                checked={filtered.length > 0 && filtered.every((r) => selected.has(r.student?.email))}
                onChange={(e) =>
                  setSelected(e.target.checked ? new Set(filtered.filter((r) => !r.verifiedAt).map((r) => r.student?.email)) : new Set())
                }
              />
              Select unverified on this page
            </label>
            <Button onClick={() => setConfirmBulk(true)} disabled={bulk.busy || selected.size === 0} size="sm">
              <CheckCheck className="h-4 w-4" /> Mark present & verify ({selected.size})
            </Button>
          </div>

          {bulk.msg && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{bulk.msg}</p>}
          {bulk.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{bulk.error}</p>}
          {rowErr && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{rowErr}</p>}

          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                  <th className="px-4 py-3.5 w-8"></th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">ID · Branch · Year</th>
                  <th className="px-4 py-3.5">Registered</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender/50">
                {filtered.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-accent-600 disabled:opacity-30"
                        disabled={Boolean(r.verifiedAt)}
                        checked={selected.has(r.student?.email)}
                        onChange={() => toggle(r.student?.email)}
                        aria-label={`Select ${r.student?.name}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={r.student?.name} src={r.student?.profilePhoto} size="sm" />
                        <div>
                          <p className="font-semibold text-ink">{r.student?.name}</p>
                          <p className="text-xs text-mauve/70">{r.student?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-mauve">
                      {[r.student?.studentId, r.student?.branch, r.student?.year].filter(Boolean).join(' · ') || '— profile incomplete —'}
                    </td>
                    <td className="px-4 py-3 text-xs text-mauve">{fmtDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      {r.verifiedAt ? (
                        <StatusPill status="present" label={`Present · verified ${fmtDateTime(r.verifiedAt)}`} />
                      ) : (
                        <StatusPill status={r.attendanceStatus === 'absent' ? 'absent' : 'pending'} />
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!r.verifiedAt ? (
                        <button
                          onClick={() => verifyOne(r)}
                          className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          Mark present
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-mauve/50">done</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs leading-relaxed text-mauve/70">
            Verifying attendance awards <span className="font-bold text-accent-600">20 impact points</span>
            {event?.category === 'Blood Donation' ? ' + 50 blood-donation points' : ''} and unlocks any referral points the
            student earned. Every verification is written to the audit trail.
          </p>
        </>
      )}

      <ConfirmDialog
        open={confirmBulk}
        onClose={() => setConfirmBulk(false)}
        onConfirm={verifySelected}
        busy={bulk.busy}
        danger={false}
        title="Verify attendance"
        body={`Mark ${selected.size} student(s) PRESENT and award impact points? This is written to the audit trail.`}
        confirmLabel="Verify attendance"
      />
    </div>
  );
}
