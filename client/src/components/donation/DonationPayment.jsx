import { useState } from 'react';
import { CreditCard, ShieldCheck } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { donationApi } from '../../api/endpoints';
import { inr } from '../../lib/format';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

/**
 * Gateway dialog for a monetary contribution pledge.
 *  - mock provider (dev/demo): a clearly labelled simulation, no real money moves
 *  - razorpay (production): real checkout, signature verified server-side
 *
 * The pledge itself already exists by the time this opens — only its payment
 * state changes here — so closing or dismissing this never loses the pledge.
 */
/**
 * A visually convincing stand-in for a UPI QR, used ONLY while the payment
 * provider is `mock`.
 *
 * It is deliberately NOT a real QR code:
 *  - the module grid is derived from the order id, so it is stable for a given
 *    pledge but changes between pledges (it looks like a real one at a glance),
 *  - it is a `<div>` grid of squares, not an encoded QR — no phone camera can
 *    read it, so nobody can be tricked into scanning it,
 *  - the caption above it says TEST MODE in the brand accent.
 *
 * The day the real gateway is enabled this component stops being rendered at
 * all — Razorpay's own checkout replaces it.
 */
function MockQr({ amount, orderId }) {
  const N = 21; // a QR is 21x21 at version 1; matching the proportion reads as "real"
  const seed = String(orderId || '').split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);

  // Three finder patterns in the corners, exactly like a real QR, so the eye
  // reads this as a QR rather than as noise.
  const isFinder = (x, y) =>
    (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);

  const cells = [];
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      if (isFinder(x, y)) {
        const fx = x >= N - 7 ? x - (N - 7) : x;
        const fy = y >= N - 7 ? y - (N - 7) : y;
        const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3));
        const on = ring !== 2 && ring <= 3;
        if (on) cells.push(<span key={`${x}-${y}`} className="bg-ink" />);
        continue;
      }
      // quiet zone so the finder patterns don't collide with data
      if ((x === 7 && y < 8) || (y === 7 && x < 8) || (x === N - 8 && y < 8) || (y === N - 8 && x < 8)) continue;
      // simple xorshift keeps the "data" varied but deterministic per order
      const bit = ((seed ^ (x * 73856093) ^ (y * 19349663)) >>> ((x + y) % 16)) & 1;
      if (bit) cells.push(<span key={`${x}-${y}`} className="bg-ink" />);
    }
  }

  return (
    <div className="border border-amber-300 bg-amber-50 p-5">
      <p className="text-center font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-amber-800">
        Scan to pay · simulated
      </p>
      <div className="mx-auto mt-4 w-fit border-4 border-white bg-white p-2">
        <div className="grid grid-cols-[repeat(21,minmax(0,1fr))]" style={{ width: 176, height: 176 }}>
          {cells}
        </div>
      </div>
      <p className="mt-3 text-center text-xs font-semibold text-amber-800">{inr(amount)}</p>
      <p className="mt-1.5 text-center text-[11px] leading-relaxed text-amber-700">
        Demonstration QR only — this cannot be scanned and no money will be collected.
      </p>
    </div>
  );
}

export default function DonationPayment({ open, slug, reference, payment, onSuccess, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function confirm(body) {
    setBusy(true);
    setError(null);
    try {
      const r = await donationApi.confirmPayment(slug, reference, body);
      onSuccess?.(r.donation);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function payWithRazorpay() {
    setBusy(true);
    setError(null);
    try {
      await loadScript('https://checkout.razorpay.com/v1/checkout.js');
      const rz = new window.Razorpay({
        key: payment.keyId,
        amount: Math.round(payment.amount * 100),
        currency: 'INR',
        name: 'NSS MMMUT',
        description: 'Donation pledge',
        order_id: payment.orderId,
        // the donor's own details were captured on the form, so prefill what we have
        prefill: { name: payment.pname, email: payment.pemail, contact: payment.pcontact },
        notes: { reference },
        theme: { color: '#d24b25' },
        handler: (resp) => confirm(resp),
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed at the gateway.');
        setBusy(false);
      });
      rz.open();
      setBusy(false);
    } catch {
      setError('Could not open the payment gateway. Please check your connection.');
      setBusy(false);
    }
  }

  if (!payment) return null;

  return (
    <Modal open={open} onClose={busy ? undefined : onCancel} title="Complete your contribution">
      {payment.provider === 'mock' ? (
        <div className="space-y-5">
          <div className="rounded border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
            TEST MODE — this simulates the payment gateway. No real money moves here.
          </div>

          <MockQr amount={payment.amount} orderId={payment.orderId} />

          <div className="border border-ink/10 bg-ink-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-mauve">Contribution</span>
              <span className="tnum font-display text-xl font-bold text-ink">{inr(payment.amount)}</span>
            </div>
            <p className="mt-2 font-mono text-[10px] text-mauve/70">reference: {reference}</p>
            <p className="font-mono text-[10px] text-mauve/70">order: {payment.orderId}</p>
          </div>

          {error && <p className="rounded bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{error}</p>}
          <div className="grid gap-2.5">
            <Button onClick={() => confirm({ orderId: payment.orderId })} disabled={busy} size="lg" className="w-full">
              <CreditCard className="h-4 w-4" /> {busy ? 'Processing…' : 'Simulate successful payment'}
            </Button>
            <button
              onClick={onCancel}
              disabled={busy}
              className="w-full py-2.5 text-xs font-semibold text-mauve/70 transition hover:text-ink"
            >
              Skip payment for now
            </button>
          </div>
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-mauve/70">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            The server never stores card data — only the order id, transaction reference and status.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="border border-ink/10 bg-ink-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-mauve">Contribution</span>
              <span className="tnum font-display text-xl font-bold text-ink">{inr(payment.amount)}</span>
            </div>
            <p className="mt-2 font-mono text-[10px] text-mauve/70">reference: {reference}</p>
          </div>
          {error && <p className="rounded bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{error}</p>}
          <Button onClick={payWithRazorpay} disabled={busy} size="lg" className="w-full">
            <CreditCard className="h-4 w-4" /> Pay securely with Razorpay
          </Button>
          <button
            onClick={onCancel}
            disabled={busy}
            className="w-full py-2 text-xs font-semibold text-mauve/70 transition hover:text-ink"
          >
            Pay later — my pledge is already saved
          </button>
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-mauve/70">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Card details go straight to the gateway. We only store the transaction reference.
          </p>
        </div>
      )}
    </Modal>
  );
}