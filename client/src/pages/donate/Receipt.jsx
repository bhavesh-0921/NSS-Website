import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ClipboardCopy, Download, HandHeart, IndianRupee, Package, Printer, Search, ShieldCheck,
} from 'lucide-react';
import { donationApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Form';
import { normalizeIndianMobile } from '../../lib/whatsapp';
import { RULES } from '../../lib/donationValidation';
import { fmtDate, inr } from '../../lib/format';

/**
 * Printable Contribution receipt.
 *
 * Uses the browser's own print engine ("Save as PDF") rather than a PDF library:
 * no dependency, no bundle weight, and the file is a real PDF the donor can keep
 * or forward. The print stylesheet hides everything that is not the receipt, so
 * what comes out is a clean single-page document.
 *
 * The same reference + mobile two-factor check guards it as the status lookup —
 * a receipt is a record of someone's contribution, so it must not be guessable.
 */
export default function Receipt() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const [reference, setReference] = useState(params.get('ref') || '');
  const [mobile, setMobile] = useState('');
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [state, setState] = useState({ busy: false, error: null });
  const [copied, setCopied] = useState(false);

  async function lookup(e) {
    e.preventDefault();
    const found = {};
    const ref = reference.trim().toUpperCase();
    if (!ref) found.reference = 'Enter your reference number';
    const mob = RULES.mobile(mobile);
    if (mob) found.mobile = mob;
    setErrors(found);
    if (Object.keys(found).length) return;

    setState({ busy: true, error: null });
    setResult(null);
    try {
      const r = await donationApi.track(slug, ref, normalizeIndianMobile(mobile));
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

  if (result) {
    const d = result.donation;
    const paid = d.payment?.status === 'paid';
    const received = d.status === 'received';

    return (
      <div className="bg-paper py-10 sm:py-14">
        <div className="container-page max-w-3xl">
          {/* screen-only controls — hidden when printing */}
          <div className="print:hidden">
            <Link to={`/events/${slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
              <ArrowLeft className="h-4 w-4" /> Back to the event
            </Link>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">Your receipt</h1>
                <p className="mt-1 text-sm text-mauve">
                  Print it or save it as a PDF — it carries the reference you need to check this pledge later.
                </p>
              </div>
              <Button onClick={() => window.print()} size="lg">
                <Download className="h-4 w-4" /> Download / Print
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={copyReference}
                className="inline-flex items-center gap-2 rounded border border-ink/15 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink transition hover:border-ink"
              >
                <ClipboardCopy className="h-3.5 w-3.5" />
                {copied ? 'Reference copied' : 'Copy reference'}
              </button>
              <Link
                to={`/events/${slug}/donate/status?ref=${d.reference}`}
                className="inline-flex items-center gap-2 rounded border border-ink/15 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink transition hover:border-ink"
              >
                <Search className="h-3.5 w-3.5" /> Track this pledge
              </Link>
            </div>
          </div>

          <article className="mt-8 border border-ink/15 bg-white p-8 print:mt-0 print:border-0 print:p-0">
            <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-ink pb-5">
              <div>
                <p className="font-display text-xl font-bold text-ink">NSS Cell, MMMUT</p>
                <p className="mt-1 text-xs text-mauve">
                  Madan Mohan Malaviya University of Technology, Gorakhpur
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mauve">Contribution receipt</p>
                <p className="mt-1 font-display text-lg font-bold text-ink">{result.event.title}</p>
              </div>
            </header>

            <div className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {[
                ['Reference', d.reference],
                ['Date', fmtDate(d.createdAt, { weekday: 'short' })],
                ['Received from', d.donor.name],
                ['Branch', d.donor.branch],
                ['Roll number', d.donor.rollNo],
                ['Mobile', d.donor.mobile],
                ['Email', d.donor.email],
                d.volunteer?.name ? ['Credited volunteer', `${d.volunteer.name} (${d.volunteer.rollNo})`] : null,
              ]
                .filter(Boolean)
                .map(([label, value]) => (
                  <div key={label}>
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-mauve">{label}</p>
                    <p className="mt-0.5 break-words text-sm font-semibold text-ink">{value}</p>
                  </div>
                ))}
            </div>

            <div className="mt-7 border-y border-ink/15 py-5">
              {d.type === 'monetary' ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-mauve">Amount contributed</p>
                    <p className="tnum mt-1 font-display text-3xl font-bold text-ink">{inr(d.amount)}</p>
                  </div>
                  <span className="flex items-center gap-2 rounded border border-emerald-800/25 bg-emerald-50 px-3.5 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-800">
                    <IndianRupee className="h-3.5 w-3.5" />
                    {paid ? `Payment received · ${fmtDate(d.payment.paidAt)}` : 'Payment pending'}
                  </span>
                </div>
              ) : (
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-mauve">Items pledged</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink">{d.itemsText}</p>
                  <p className="mt-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-mauve">
                    <Package className="h-3.5 w-3.5" />
                    {d.itemCount ? `${d.itemCount} items` : 'Count to be confirmed'}
                    {received ? ' · collected' : ' · awaiting handover'}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-mauve">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Generated from the NSS contribution register. Issued for the pledge recorded above; this receipt carries no
                tax exemption claim.
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em]">nssmmmut.ac.in</p>
            </div>

            <p className="mt-6 border-t border-dashed border-ink/20 pt-4 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-mauve">
              Check your status anytime with this reference
            </p>
          </article>

          <p className="print:hidden mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-mauve/70">
            <HandHeart className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Keep the reference number safe — together with your mobile number it is the only way to open this pledge
            again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper py-12 sm:py-16">
      <div className="container-page max-w-xl">
        <Link to={`/events/${slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to the event
        </Link>

        <header className="mt-5 border-b border-ink/10 pb-7">
          <p className="eyebrow">Contribution receipt</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">Download your receipt</h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink/70">
            Enter your reference number and the mobile number you contributed with. You can then print it or save it as a PDF.
          </p>
        </header>

        <form onSubmit={lookup} className="card mt-8 space-y-4 p-6">
          <Field label="Reference number" required error={errors.reference}>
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
            <Printer className="h-4 w-4" /> {state.busy ? 'Looking up…' : 'Get my receipt'}
          </Button>
        </form>

        <p className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-mauve/70">
          <HandHeart className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Want to see how your contribution is progressing instead? Use{' '}
          <Link to={`/events/${slug}/donate/status`} className="font-semibold text-accent-700 underline underline-offset-2">
            track your pledge
          </Link>
          .
        </p>
      </div>
    </div>
  );
}