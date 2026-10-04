/**
 * Contextual pipeline actions for a contribution row.
 * Renders only the actions valid for the current state.
 */
import { useState } from 'react';
import { CheckCircle2, CalendarClock, PackageCheck, XCircle } from 'lucide-react';
import Modal from '../ui/Modal';
import { Field, Select } from '../ui/Form';

export default function ContributionActions({ contribution, pickupSlots = [], onChanged, onError }) {
  const [dialog, setDialog] = useState(null); // 'schedule' | 'reject'
  const [slot, setSlot] = useState(pickupSlots[0] || '');
  const [collector, setCollector] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function act(action, extra = {}) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/contributions/${contribution._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || 'Action failed');
      setDialog(null);
      onChanged?.();
    } catch (e) {
      onError?.(e.message);
    } finally {
      setBusy(false);
    }
  }

  const canSchedule =
    contribution.type === 'physical' && contribution.deliveryMode === 'pickup' && contribution.collectionStatus === 'not_scheduled';
  const canReceive =
    contribution.type === 'physical' && ['not_scheduled', 'scheduled'].includes(contribution.collectionStatus);
  const canVerify =
    contribution.verificationStatus === 'pending' &&
    !(contribution.type === 'monetary' && contribution.paymentStatus !== 'paid') &&
    !(contribution.type === 'physical' && contribution.collectionStatus !== 'received');
  const canReject = contribution.verificationStatus === 'pending';

  return (
    <>
      <div className="flex flex-wrap justify-end gap-1.5">
        {canSchedule && (
          <button
            onClick={() => setDialog('schedule')}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            <CalendarClock className="h-3.5 w-3.5" /> Schedule pickup
          </button>
        )}
        {canReceive && (
          <button
            onClick={() => act('receive')}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 transition hover:bg-violet-100 disabled:opacity-50"
          >
            <PackageCheck className="h-3.5 w-3.5" /> Mark received
          </button>
        )}
        {canVerify && (
          <button
            onClick={() => act('verify')}
            disabled={busy}
            title="Verify — confirms the contribution"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
          </button>
        )}
        {canReject && (
          <button
            onClick={() => setDialog('reject')}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-mauve/70 transition hover:bg-red-50 hover:text-red-600"
          >
            <XCircle className="h-3.5 w-3.5" /> Reject
          </button>
        )}
      </div>

      <Modal open={dialog === 'schedule'} onClose={() => setDialog(null)} title="Schedule pickup">
        <div className="space-y-4">
          <Field label="Slot">
            <Select value={slot} onChange={(e) => setSlot(e.target.value)}>
              <option value="">No fixed slot</option>
              {pickupSlots.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Assigned volunteer">
            <input
              className="input"
              value={collector}
              onChange={(e) => setCollector(e.target.value)}
              placeholder="e.g. Rohan (Collection Volunteer)"
            />
          </Field>
          <button
            onClick={() => act('schedule', { slot, collector })}
            disabled={busy}
            className="w-full rounded-full bg-accent-600 py-3 text-sm font-bold text-white transition hover:bg-accent-700 disabled:opacity-50"
          >
            {busy ? 'Scheduling…' : 'Confirm schedule'}
          </button>
        </div>
      </Modal>

      <Modal open={dialog === 'reject'} onClose={() => setDialog(null)} title="Reject contribution">
        <div className="space-y-4">
          <Field label="Reason (shown to the student)" required>
            <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Items not handed over at drop-off" />
          </Field>
          <button
            onClick={() => {
              if (!note.trim()) return;
              act('reject', { note });
            }}
            disabled={busy || !note.trim()}
            className="w-full rounded-full bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? 'Rejecting…' : 'Reject contribution'}
          </button>
        </div>
      </Modal>
    </>
  );
}
