import { useState } from 'react';
import { CreditCard, ShieldCheck } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { campaignApi } from '../../api/endpoints';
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
 * Payment dialog for monetary contributions.
 * - mock provider (dev/demo): clearly labeled simulation
 * - razorpay (production): real checkout with server-side signature verification
 */
export default function PaymentModal({ open, onClose, contributionId, payment, onSuccess, onError }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function confirm(body) {
    setBusy(true);
    setError(null);
    try {
      const r = await campaignApi.confirmPayment(contributionId, body);
      onSuccess?.(r.contribution);
      onClose?.();
    } catch (e) {
      setError(e.message);
      onError?.(e);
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
        description: 'Campaign contribution',
        order_id: payment.orderId,
        prefill: { name: payment.pname, email: payment.pemail },
        theme: { color: '#EA580C' },
        handler: (resp) => confirm(resp),
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed at the gateway.');
        setBusy(false);
      });
      rz.open();
      setBusy(false);
    } catch (e) {
      setError('Could not open the payment gateway. Check your connection.');
      setBusy(false);
    }
  }

  if (!payment) return null;

  return (
    <Modal open={open} onClose={busy ? undefined : onClose} title="Complete your contribution">
      {payment.provider === 'mock' ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
            TEST MODE — this simulates the payment gateway. In production this screen is Razorpay checkout; no real money
            moves here.
          </div>
          <div className="rounded-2xl bg-ink-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-mauve">Contribution</span>
              <span className="font-display text-xl font-bold text-ink">{inr(payment.amount)}</span>
            </div>
            <p className="mt-2 font-mono text-[10px] text-mauve/70">order: {payment.orderId}</p>
          </div>
          {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{error}</p>}
          <div className="grid gap-2.5">
            <Button onClick={() => confirm({ orderId: payment.orderId })} disabled={busy} size="lg" className="w-full">
              <CreditCard className="h-4 w-4" /> {busy ? 'Processing…' : 'Simulate successful payment'}
            </Button>
            <button
              onClick={() => confirm({ orderId: payment.orderId, fail: true })}
              disabled={busy}
              className="w-full rounded-full py-2.5 text-xs font-semibold text-mauve/70 transition hover:text-red-600"
            >
              Simulate failed payment
            </button>
          </div>
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-mauve/70">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            The server never stores card data — only the order id, transaction reference and status.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl bg-ink-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-mauve">Contribution</span>
              <span className="font-display text-xl font-bold text-ink">{inr(payment.amount)}</span>
            </div>
          </div>
          {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{error}</p>}
          <Button onClick={payWithRazorpay} disabled={busy} size="lg" className="w-full">
            <CreditCard className="h-4 w-4" /> Pay securely with Razorpay
          </Button>
        </div>
      )}
    </Modal>
  );
}
