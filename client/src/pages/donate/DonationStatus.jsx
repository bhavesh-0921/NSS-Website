import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, CalendarClock, CheckCircle2, ClipboardCopy, Hourglass, MapPin, Package, Receipt as ReceiptIcon, Search, ShieldCheck, XCircle,
} from 'lucide-react';
import { donationApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Form';
import { ErrorState } from '../../components/ui/States';
import StatusPill from '../../components/ui/StatusPill';
import { normalizeIndianMobile } from '../../lib/whatsapp';
import { RULES } from '../../lib/donationValidation';
import { fmtDate, inr } from '../../lib/format';

/**
 * Public pledge tracker.
 *
 * The donor arrives here straight from their receipt, so `?ref=` is prefilled —
 * they should only ever have to type their mobile. Two factors are required
 * (reference + mobile) because a reference alone would expose one student's
 * details to anyone who guessed it.
 */
export default function DonationStatus() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const [reference, setReference] = useState(params.get('ref') || '');
  const [mobile, setMobile] = useState('');
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [state, setState] = useState({ busy: false, error: null });
  const [copied, setCopied] = useState(false);

  function validate() {
    const found = {};
    const ref = reference.trim().toUpperCase();
    if (!ref) found.reference = 'Enter your reference number';
    else if (ref.length < 6) found.reference = 'That reference looks too short';
    const mob = RULES.mobile(mobile);
    if (mob) found.mobile = mob;
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function lookup(e) {
    e.preventDefault();
    if (!validate()) return;
    setState({ busy: true, error: null });
    setResult(null);
    try {
      const r = await donationApi.track(slug, reference.trim().toUpperCase(), normalizeIndianMobile(mobile));
      setResult(r);
    } catch (err) {
      setState({ busy: false, error: err.message });
    }
  }

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(result.donation.reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="bg-paper py-12 sm:py-16">
      <div className="container-page max-w-2xl">
        <Link to={`/events/${slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to the event
        </Link>

        <header className="mt-5 border-b border-ink/10 pb-7">
          <p className="eyebrow">Your pledge</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">Check your status</h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink/70">
            Enter your reference number and the mobile number you contributed with. This is where you will see your
            collection date, time and place once the team has allotted it.
          </p>
        </header>

        <form onSubmit={lookup} className="card mt-8 space-y-4 p-6">
          <Field label="Reference number" required error={errors.reference} hint="Printed on your receipt — looks like AAYANSH26-7QF4KD">
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value.toUpperCase())}
              placeholder="AAYANSH26-XXXXXX"
              className={`font-mono uppercase ${errors.reference ? 'border-red-400' : ''}`}
            />
          </Field>
          <Field label="Mobile number" required error={errors.mobile}>
            <Input
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10-digit mobile number"
              inputMode="tel"
              className={errors.mobile ? 'border-red-400' : ''}
            />
          </Field>
          {state.error && <p className="rounded bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>}
          <Button type="submit" disabled={state.busy} size="lg" className="w-full">
            <Search className="h-4 w-4" /> {state.busy ? 'Looking up…' : 'Check my status'}
          </Button>
        </form>

        {result && <PledgeStatus result={result} slug={slug} copied={copied} onCopy={copyReference} />}
      </div>
    </div>
  );
}

/**
 * The donor's own view of their pledge: what they gave, what state it is in,
 * and — once allotted — exactly when and where to bring it.
 */
function PledgeStatus({ result, slug, copied, onCopy }) {
  const d = result.donation;
  const a = d.allotment;

  const steps = [
    { key: 'submitted', label: 'Pledge received', icon: CheckCircle2 },
    { key: 'allotted', label: 'Slot allotted', icon: CalendarClock },
    { key: 'received', label: 'Items collected', icon: Package },
  ];
  const order = ['submitted', 'allotted', 'received'];
  const reached = d.status === 'rejected' ? 0 : order.indexOf(d.status);

  return (
    <div className="mt-8 animate-fade-up space-y-6">
      {/* reference */}
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mauve">Reference</p>
            <p className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">{d.reference}</p>
          </div>
          <StatusPill status={d.status} />
        </div>
        <button
          onClick={onCopy}
          className="mt-4 inline-flex items-center gap-2 rounded border border-ink/15 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink transition hover:border-ink"
        >
          {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy reference'}
        </button>
      </div>

      {d.status === 'rejected' ? (
        <div className="card border-red-200 bg-red-50/50 p-6">
          <p className="flex items-center gap-2 font-display text-lg font-bold text-red-900">
            <XCircle className="h-5 w-5" /> This pledge could not be accepted
          </p>
          {d.rejectReason && <p className="mt-2 text-sm leading-relaxed text-red-800">{d.rejectReason}</p>}
          <p className="mt-3 text-sm leading-relaxed text-red-700">
            If you believe this is a mistake, reply to the message the cell sent you or contact them directly.
          </p>
        </div>
      ) : (
        <>
          {/* progress rail */}
          <ol className="card p-6">
            {steps.map((s, i) => {
              const done = i < reached;
              const current = i === reached;
              return (
                <li key={s.key} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                        done ? 'bg-emerald-500 text-white' : current ? 'bg-accent-600 text-white' : 'bg-ink-50 text-mauve/50'
                      }`}
                    >
                      <s.icon className="h-4 w-4" />
                    </span>
                    {i < steps.length - 1 && <span className={`my-1 w-0.5 flex-1 ${done ? 'bg-emerald-500/40' : 'bg-ink-100'}`} />}
                  </div>
                  <div className="pb-6">
                    <p className={`text-sm font-semibold ${current ? 'text-accent-700' : done ? 'text-ink' : 'text-mauve/50'}`}>
                      {s.label}
                    </p>
                    {current && <p className="mt-0.5 text-xs text-mauve">Current stage</p>}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* the allotted slot — the whole point of this page */}
          {a?.date && (
            <div className="card border-accent-200 bg-accent-50/40 p-6">
              <p className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <CalendarClock className="h-5 w-5 text-accent-600" /> Your collection slot
              </p>
              <dl className="mt-4 divide-y divide-accent-100 text-sm">
                {[['Date', fmtDate(a.date, { weekday: 'long' })], ['Time', a.time], ['Place', a.place]]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex items-start justify-between gap-6 py-2.5">
                      <dt className="shrink-0 font-semibold text-mauve/70">{k}</dt>
                      <dd className="text-right font-semibold text-ink">{v}</dd>
                    </div>
                  ))}
              </dl>
              {a.instructions && (
                <p className="mt-4 flex items-start gap-2 border-t border-accent-100 pt-4 text-xs leading-relaxed text-ink/70">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-600" />
                  {a.instructions}
                </p>
              )}
              <p className="mt-4 text-xs leading-relaxed text-mauve">
                {result.reminderSentAt
                  ? 'This slot was sent to you on WhatsApp.'
                  : 'Our team will also send this to you on WhatsApp — keep an eye on your messages.'}
              </p>
            </div>
          )}

          {d.status === 'submitted' && (
            <div className="card p-6">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Hourglass className="h-4 w-4 text-mauve" /> Waiting for the team
              </p>
              <p className="mt-2 text-sm leading-relaxed text-mauve">
                Your pledge is with the NSS team. They will allot you a date, time and place, and send the details on
                WhatsApp. There is nothing more for you to do right now.
              </p>
            </div>
          )}

          {/* what they gave */}
          <div className="card p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mauve">Your contribution</p>
            {d.type === 'monetary' ? (
              <p className="tnum mt-2 font-display text-2xl font-bold text-ink">{inr(d.amount)}</p>
            ) : (
              <>
                <p className="mt-2 text-sm leading-relaxed text-ink">{d.itemsText}</p>
                {d.itemCount ? <p className="mt-1 text-xs text-mauve">{d.itemCount} items</p> : null}
              </>
            )}
            {d.type === 'monetary' && (
              <p className="mt-3">
                <StatusPill status={d.payment?.status === 'paid' ? 'paid' : 'pending'} />
              </p>
            )}
            {d.volunteer?.name && (
              <p className="mt-4 border-t border-lavender/50 pt-4 text-xs text-mauve">
                Credited to volunteer <span className="font-semibold text-ink">{d.volunteer.name}</span>{' '}
                ({d.volunteer.rollNo}) — thank you for encouraging this contribution.
              </p>
            )}
          </div>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-mauve/70">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            This page shows only your own pledge. Share nothing but the reference number publicly.
          </p>

          {/* the receipt the donor can keep */}
          <div className="card p-6">
            <p className="font-display text-lg font-bold text-ink">Need proof of Your contribution?</p>
            <p className="mt-1.5 text-sm leading-relaxed text-mauve">
              Download or print a receipt for this pledge. It carries your reference, so you can check the status
              again at any time.
            </p>
            <Button
              to={`/events/${slug}/donate/receipt?ref=${d.reference}`}
              variant="outline"
              size="md"
              className="mt-4"
            >
              <ReceiptIcon className="h-4 w-4" /> Get my receipt
            </Button>
          </div>
        </>
      )}
    </div>
  );
}