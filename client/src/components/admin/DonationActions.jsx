import { useState } from 'react';
import {
  CalendarClock, CheckCircle2, ClipboardCopy, MessageCircle, Send, XCircle,
} from 'lucide-react';
import Modal from '../ui/Modal';
import { Field, Input, Textarea } from '../ui/Form';
import { adminApi } from '../../api/endpoints';
import { prettyMobile } from '../../lib/whatsapp';
import { fmtDate } from '../../lib/format';

const toLocalInput = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};

/**
 * The NSS team's action set for one pledge, and nothing more — each button only
 * appears when it is legal in the current state, so the console never offers an
 * action the server would reject.
 *
 * After a slot is allotted the API hands back a ready-to-send WhatsApp link.
 * The platform does not send anything itself; the admin taps the link, WhatsApp
 * opens on the cell's own number with the message written, and pressing
 * "Mark reminder sent" records it so nobody sends the same reminder twice.
 */
export default function DonationActions({ donation, places = [], windows = [], onChanged, onError }) {
  const [dialog, setDialog] = useState(null); // 'allot' | 'reject' | 'whatsapp'
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState({
    date: toLocalInput(donation.allotment?.date),
    time: donation.allotment?.time || '',
    place: donation.allotment?.place || places[0] || '',
    instructions: donation.allotment?.instructions || '',
  });
  const [reason, setReason] = useState('');
  const [reminder, setReminder] = useState(null);
  const [copied, setCopied] = useState(false);

  async function act(action, extra = {}) {
    setBusy(true);
    try {
      const res = await adminApi.donationAction(donation._id, { action, ...extra });
      setDialog(null);
      // the server builds the authoritative message — we only render it
      if (res.reminder) setReminder(res.reminder);
      onChanged?.();
    } catch (e) {
      onError?.(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyMessage() {
    if (!reminder?.message) return;
    try {
      await navigator.clipboard.writeText(reminder.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const rejected = donation.status === 'rejected';
  const received = donation.status === 'received';
  const canAllot = !received && !rejected;
  const canReject = !received && !rejected;
  const canReceive = !received && !rejected;
  const canRemind = Boolean(donation.allotment?.date) && !received && !rejected;
  const reminded = Boolean(donation.reminder?.sentAt);

  return (
    <>
      <div className="flex flex-wrap justify-end gap-1.5">
        {canAllot && (
          <button
            onClick={() => setDialog('allot')}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            <CalendarClock className="h-3.5 w-3.5" /> {donation.allotment?.date ? 'Re-allot' : 'Allot slot'}
          </button>
        )}
        {canRemind && (
          <button
            onClick={() => setDialog('whatsapp')}
            title={reminded ? 'Reminder already sent — open it again' : 'Send the collection reminder'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              reminded
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'bg-accent-50 text-accent-700 hover:bg-accent-100'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" /> {reminded ? 'Reminder sent' : 'Send reminder'}
          </button>
        )}
        {canReceive && (
          <button
            onClick={() => act('receive')}
            disabled={busy}
            title="Confirm the items/materials were physically handed over"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Mark received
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

      {/* allot date / time / place */}
      <Modal open={dialog === 'allot'} onClose={() => setDialog(null)} title="Allot a collection slot">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-mauve">
            Set when and where <span className="font-semibold text-ink">{donation.donor?.name}</span> should hand
            over the contribution. The contributor sees this on their status page, and you will get a ready-to-send WhatsApp
            message afterwards.
          </p>
          <Field label="Date" required>
            <Input type="date" value={slot.date} onChange={(e) => setSlot({ ...slot, date: e.target.value })} />
          </Field>
          <Field label="Time" required hint="e.g. 11:00 AM – 2:00 PM">
            {windows.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {windows.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setSlot({ ...slot, time: w })}
                    className={`rounded border px-3 py-1.5 text-xs font-semibold transition ${
                      slot.time === w ? 'border-accent-600 bg-accent-600 text-white' : 'border-lavender/60 text-ink hover:border-accent-600'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            ) : null}
            <Input
              value={slot.time}
              onChange={(e) => setSlot({ ...slot, time: e.target.value })}
              placeholder="e.g. 11:00 AM – 2:00 PM"
              className="mt-2"
            />
          </Field>
          <Field label="Place" required>
            {places.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {places.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSlot({ ...slot, place: p })}
                    className={`rounded border px-3 py-1.5 text-xs font-semibold transition ${
                      slot.place === p ? 'border-accent-600 bg-accent-600 text-white' : 'border-lavender/60 text-ink hover:border-accent-600'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
            <Input
              value={slot.place}
              onChange={(e) => setSlot({ ...slot, place: e.target.value })}
              placeholder="e.g. NSS Office, Block C"
              className="mt-2"
            />
          </Field>
          <Field label="Instructions for the contributor" hint="Optional — appears in the WhatsApp message and on their status page.">
            <Textarea
              rows={2}
              value={slot.instructions}
              onChange={(e) => setSlot({ ...slot, instructions: e.target.value })}
              placeholder="e.g. Please pack the items in a bag and come to the second floor office."
            />
          </Field>
          <button
            onClick={() => act('allot', { date: slot.date, time: slot.time, place: slot.place, instructions: slot.instructions })}
            disabled={busy || !slot.date || !slot.time || !slot.place}
            className="w-full rounded-full bg-accent-600 py-3 text-sm font-bold text-white transition hover:bg-accent-700 disabled:opacity-40"
          >
            {busy ? 'Saving…' : 'Confirm slot'}
          </button>
        </div>
      </Modal>

      {/* the WhatsApp reminder — generated server-side, sent by the admin's own hand */}
      <Modal
        open={dialog === 'whatsapp'}
        onClose={() => setDialog(null)}
        title="Collection reminder"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-mauve">
            Tap below to open WhatsApp with this message already written. It goes from the cell&rsquo;s own number to{' '}
            <span className="font-semibold text-ink">{prettyMobile(donation.donor?.mobile)}</span>.
          </p>

          {reminder?.message ? (
            <div className="space-y-3">
              <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap border border-ink/10 bg-ink-50 p-4 font-sans text-xs leading-relaxed text-ink">
                {reminder.message}
              </pre>
              <div className="grid gap-2.5">
                {reminder.link ? (
                  <a
                    href={reminder.link}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => act('mark-reminder-sent')}
                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
                  >
                    <Send className="h-4 w-4" /> Open WhatsApp &amp; send
                  </a>
                ) : (
                  <p className="rounded bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
                    This mobile number is not a valid 10-digit number, so WhatsApp cannot be opened for them. Copy the
                    message and send it manually.
                  </p>
                )}
                <button
                  onClick={copyMessage}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 py-2.5 text-xs font-bold text-ink transition hover:border-ink"
                >
                  {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                  {copied ? 'Message copied' : 'Copy message instead'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="border border-ink/10 bg-ink-50 p-4 text-sm">
                <p className="font-semibold text-ink">{donation.donor?.name}</p>
                <p className="mt-1 text-mauve">{prettyMobile(donation.donor?.mobile)}</p>
                {donation.allotment?.date && (
                  <p className="mt-3 text-sm text-ink">
                    {fmtDate(donation.allotment.date)} · {donation.allotment.time} · {donation.allotment.place}
                  </p>
                )}
              </div>
              <button
                onClick={() => act('mark-reminder-sent')}
                disabled={busy}
                className="w-full rounded-full bg-accent-600 py-3 text-sm font-bold text-white transition hover:bg-accent-700 disabled:opacity-50"
              >
                {busy ? 'Working…' : 'I have sent the reminder'}
              </button>
            </>
          )}

          {reminder && (
            <p className="text-[11px] leading-relaxed text-mauve/70">
              Recording the send keeps the list honest — you will not be asked to remind the same contributor twice.
            </p>
          )}
        </div>
      </Modal>

      {/* reject */}
      <Modal open={dialog === 'reject'} onClose={() => setDialog(null)} title="Reject this pledge">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-mauve">
            The contributor sees this reason on their status page, so keep it something you would be comfortable reading out
            loud.
          </p>
          <Field label="Reason" required>
            <Textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Items listed are not usable for distribution — please contact us to discuss."
            />
          </Field>
          <button
            onClick={() => reason.trim() && act('reject', { reason: reason.trim() })}
            disabled={busy || !reason.trim()}
            className="w-full rounded-full bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? 'Rejecting…' : 'Reject pledge'}
          </button>
        </div>
      </Modal>
    </>
  );
}
