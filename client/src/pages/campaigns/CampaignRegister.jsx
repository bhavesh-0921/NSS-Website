import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, HandHeart, IndianRupee, PartyPopper, Package } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { campaignApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { LoadingState, ErrorState } from '../../components/ui/States';
import PaymentModal from '../../components/campaign/PaymentModal';
import { inr } from '../../lib/format';

const TYPE_CARDS = [
  { key: 'physical', icon: Package, title: 'Physical items', text: 'Stationery kits, books, blankets, toys…' },
  { key: 'monetary', icon: IndianRupee, title: 'Monetary', text: 'Fund the purchase of items in bulk.' },
  { key: 'volunteer', icon: HandHeart, title: 'Volunteer time', text: 'Collect, sort, pack or distribute.' },
];

export default function CampaignRegister() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(() => campaignApi.detail(slug), [slug]);

  const [step, setStep] = useState('type'); // type → details → review → pay → done
  const [form, setForm] = useState({
    type: null,
    itemType: '',
    quantity: 1,
    deliveryMode: 'pickup',
    address: '',
    preferredSlot: '',
    dropOffLocation: '',
    amountPreset: null,
    customAmount: '',
    volunteerRole: '',
    availability: '',
    referrerEmail: '',
  });
  const [submit, setSubmit] = useState({ busy: false, error: null });
  const [payment, setPayment] = useState(null);
  const [contributionId, setContributionId] = useState(null);

  if (loading) return <LoadingState label="Loading campaign…" />;
  if (error) {
    return (
      <div className="container-page py-16">
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { campaign } = data;
  const cfg = campaign.configuration || {};
  const active = campaign.computedStatus === 'active';

  if (!active) {
    return (
      <div className="container-page max-w-xl py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-ink">{campaign.name} is not accepting contributions yet</h1>
        <p className="mt-3 text-sm text-mauve">
          The campaign {campaign.computedStatus === 'upcoming' ? `starts on ${new Date(campaign.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}` : 'has ended'}. We announce every campaign on the homepage — watch that space.
        </p>
        <Button to={`/campaigns/${slug}`} variant="outline" className="mt-6">
          Back to campaign
        </Button>
      </div>
    );
  }

  const accepted = [
    cfg.acceptsPhysical && 'physical',
    cfg.acceptsMonetary && 'monetary',
    cfg.acceptsVolunteer && 'volunteer',
  ].filter(Boolean);

  const amount = form.amountPreset ?? Number(form.customAmount) ?? null;
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  function detailsValid() {
    if (form.type === 'physical') {
      if (!form.itemType) return 'Choose what you would like to contribute.';
      if (form.quantity < 1) return 'Quantity must be at least 1.';
      if (form.deliveryMode === 'pickup' && !form.address.trim()) return 'Pickup address is required.';
      if (form.deliveryMode === 'dropoff' && !form.dropOffLocation) return 'Choose a drop-off location.';
    }
    if (form.type === 'monetary') {
      if (!amount || Number.isNaN(amount)) return 'Choose or enter an amount.';
      if (amount < (cfg.minAmount ?? 10)) return `Minimum amount is ₹${cfg.minAmount ?? 10}.`;
      if (amount > (cfg.maxAmount ?? 100000)) return `Maximum amount is ₹${cfg.maxAmount ?? 100000}.`;
    }
    if (form.type === 'volunteer') {
      if (!form.volunteerRole) return 'Choose a volunteer role.';
    }
    const email = form.referrerEmail.trim();
    if (email) {
      if (!email.endsWith('@mmmut.ac.in')) return 'Referrer must be an MMMUT email address.';
      if (email.toLowerCase() === String(user.email).toLowerCase()) return 'You cannot refer yourself.';
    }
    return null;
  }

  function goReview() {
    const problem = detailsValid();
    if (problem) {
      setSubmit({ busy: false, error: problem });
      return;
    }
    setSubmit({ busy: false, error: null });
    setStep('review');
  }

  async function submitContribution() {
    setSubmit({ busy: true, error: null });
    const body = {
      type: form.type,
      referrerEmail: form.referrerEmail.trim(),
    };
    if (form.type === 'physical') {
      Object.assign(body, {
        itemType: form.itemType,
        quantity: Number(form.quantity),
        deliveryMode: form.deliveryMode,
        address: form.address,
        preferredSlot: form.preferredSlot,
        dropOffLocation: form.dropOffLocation,
      });
    } else if (form.type === 'monetary') {
      body.amount = amount;
    } else {
      Object.assign(body, { volunteerRole: form.volunteerRole, availability: form.availability });
    }

    try {
      const r = await campaignApi.contribute(slug, body);
      if (form.type === 'monetary') {
        setContributionId(r.contribution._id);
        setPayment({ ...r.payment, pname: user.name, pemail: user.email });
        setStep('pay');
      } else {
        setStep('done');
      }
    } catch (e) {
      setSubmit({ busy: false, error: e.message });
    }
  }

  const stepIndex = { type: 0, details: 1, review: 2, pay: 3, done: 4 }[step];

  return (
    <div className="bg-paper py-12">
      <div className="container-page max-w-3xl">
        <Link to={`/campaigns/${slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> {campaign.name}
        </Link>

        <h1 className="mt-4 font-display text-3xl font-bold text-ink sm:text-4xl">Contribute to {campaign.name}</h1>

        {/* stepper */}
        <ol className="mt-6 flex items-center gap-2 text-xs font-bold" aria-label="Progress">
          {['Type', 'Details', 'Review', 'Done'].map((label, i) => {
            const state = i < stepIndex ? 'done' : i === Math.min(stepIndex, 3) ? 'current' : 'todo';
            const isPay = step === 'pay';
            return (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={`flex items-center gap-2 rounded-[3px] px-3.5 py-1.5 ${
                    state === 'done' ? 'bg-emerald-50 text-emerald-700' : state === 'current' && !isPay ? 'bg-accent-600 text-white' : 'bg-ink-50 text-mauve/70'
                  }`}
                >
                  {state === 'done' && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {label}
                </span>
                {i < 3 && <span className="h-px w-4 bg-lavender/40 sm:w-8" />}
              </li>
            );
          })}
        </ol>

        {/* STEP: type */}
        {step === 'type' && (
          <div className="mt-8 animate-fade-up">
            <h2 className="font-display text-xl font-bold text-ink">How do you want to contribute?</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {TYPE_CARDS.filter((t) => accepted.includes(t.key)).map((t) => (
                <button
                  key={t.key}
                  onClick={() => {
                    set({ type: t.key, dropOffLocation: cfg.dropOffLocations?.[0]?.name || '' });
                    setSubmit({ busy: false, error: null });
                    setStep('details');
                  }}
                  className={`card group p-6 text-left transition hover:-translate-y-1 hover:border-accent-300 hover:shadow-pop`}
                >
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent-50 text-accent-600 transition group-hover:bg-accent-600 group-hover:text-white">
                    <t.icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <p className="mt-3.5 font-display text-lg font-bold text-ink">{t.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-mauve">{t.text}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP: details */}
        {step === 'details' && (
          <div className="card mt-8 animate-fade-up space-y-5 p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-ink">
              {form.type === 'physical' ? 'What are you contributing?' : form.type === 'monetary' ? 'Choose an amount' : 'Join the volunteer team'}
            </h2>

            {form.type === 'physical' && (
              <>
                <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                  <Field label="Item type" required>
                    <Select value={form.itemType} onChange={(e) => set({ itemType: e.target.value })}>
                      <option value="">Choose…</option>
                      {(cfg.itemTypes || []).map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Quantity" required>
                    <Input type="number" min="1" max="500" value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} />
                  </Field>
                </div>

                <Field label="How should we collect it?" required>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: 'pickup', label: 'Pickup from me', hint: 'A volunteer collects from your hostel/address' },
                      { key: 'dropoff', label: 'I will drop off', hint: 'Bring it to an NSS desk' },
                    ].map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => set({ deliveryMode: m.key })}
                        className={`rounded-2xl border p-4 text-left transition ${
                          form.deliveryMode === m.key ? 'border-accent-500 bg-accent-50/60 ring-4 ring-accent-500/10' : 'border-lavender hover:border-lavender'
                        }`}
                      >
                        <p className="text-sm font-bold text-ink">{m.label}</p>
                        <p className="mt-0.5 text-xs text-mauve">{m.hint}</p>
                      </button>
                    ))}
                  </div>
                </Field>

                {form.deliveryMode === 'pickup' ? (
                  <>
                    <Field label="Pickup address (hostel & room / local address)" required>
                      <Textarea
                        value={form.address}
                        onChange={(e) => set({ address: e.target.value })}
                        placeholder="e.g. Boys Hostel-7, Room 118, MMMUT Campus"
                      />
                    </Field>
                    {cfg.pickupSlots?.length > 0 && (
                      <Field label="Preferred slot (optional)" hint="The team confirms the final slot when scheduling.">
                        <Select value={form.preferredSlot} onChange={(e) => set({ preferredSlot: e.target.value })}>
                          <option value="">No preference</option>
                          {cfg.pickupSlots.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </Select>
                      </Field>
                    )}
                  </>
                ) : (
                  <Field label="Drop-off location" required>
                    <Select value={form.dropOffLocation} onChange={(e) => set({ dropOffLocation: e.target.value })}>
                      <option value="">Choose…</option>
                      {(cfg.dropOffLocations || []).map((l) => (
                        <option key={l.name} value={l.name}>
                          {l.name} — {l.description}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}
              </>
            )}

            {form.type === 'monetary' && (
              <>
                <div className="flex flex-wrap gap-2.5">
                  {(cfg.suggestedAmounts || [101, 251, 501, 1001]).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => set({ amountPreset: a, customAmount: '' })}
                      className={`rounded-[3px] border px-5 py-2.5 text-sm font-bold transition ${
                        form.amountPreset === a && !form.customAmount
                          ? 'border-accent-600 bg-accent-600 text-white shadow-chip'
                          : 'border-lavender bg-white text-ink hover:border-accent-300'
                      }`}
                    >
                      ₹{a.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
                <Field label="Or enter a custom amount" hint={`Between ₹${cfg.minAmount ?? 10} and ₹${(cfg.maxAmount ?? 100000).toLocaleString('en-IN')}`}>
                  <Input
                    type="number"
                    min={cfg.minAmount ?? 10}
                    max={cfg.maxAmount ?? 100000}
                    value={form.customAmount}
                    onChange={(e) => set({ customAmount: e.target.value, amountPreset: null })}
                    placeholder="Custom amount in ₹"
                  />
                </Field>
                <p className="rounded-2xl bg-ink-50 p-4 text-xs leading-relaxed text-mauve">
                  100% of funds go to purchasing campaign items. Impact points are the same for every contribution — the
                  platform never ranks students by money.
                </p>
              </>
            )}

            {form.type === 'volunteer' && (
              <>
                <Field label="Role" required>
                  <Select value={form.volunteerRole} onChange={(e) => set({ volunteerRole: e.target.value })}>
                    <option value="">Choose…</option>
                    {(cfg.volunteerRoles || []).map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="When are you available?" hint="Helps the team build collection and packing schedules.">
                  <Textarea value={form.availability} onChange={(e) => set({ availability: e.target.value })} placeholder="e.g. Weekday evenings after 5 PM" />
                </Field>
              </>
            )}

            <Field
              label="Inspired by a friend? (optional)"
              hint="Enter their MMMUT email — they earn recognition once your contribution is verified."
            >
              <Input
                type="email"
                value={form.referrerEmail}
                onChange={(e) => set({ referrerEmail: e.target.value })}
                placeholder="friend@mmmut.ac.in"
              />
            </Field>

            {submit.error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{submit.error}</p>}

            <div className="flex gap-3 pt-1">
              <Button variant="outline" onClick={() => setStep('type')}>Back</Button>
              <Button onClick={goReview} className="flex-1">
                Review contribution <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP: review */}
        {step === 'review' && (
          <div className="card mt-8 animate-fade-up p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-ink">Review & confirm</h2>
            <dl className="mt-5 divide-y divide-lavender/50 text-sm">
              {[
                ['Campaign', campaign.name],
                ['Type', form.type === 'physical' ? 'Physical items' : form.type === 'monetary' ? 'Monetary' : 'Volunteering'],
                form.type === 'physical' ? ['Item', `${form.quantity} × ${form.itemType}`] : null,
                form.type === 'physical' && form.deliveryMode === 'pickup'
                  ? ['Collection', `Pickup — ${form.address}${form.preferredSlot ? ` · preferred: ${form.preferredSlot}` : ''}`]
                  : null,
                form.type === 'physical' && form.deliveryMode === 'dropoff' ? ['Drop-off', form.dropOffLocation] : null,
                form.type === 'monetary' ? ['Amount', inr(amount)] : null,
                form.type === 'volunteer' ? ['Role', `${form.volunteerRole}${form.availability ? ` · ${form.availability}` : ''}`] : null,
                form.referrerEmail.trim() ? ['Referrer', form.referrerEmail.trim()] : null,
              ]
                .filter(Boolean)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-3">
                    <dt className="shrink-0 font-semibold text-mauve/70">{k}</dt>
                    <dd className="text-right font-semibold text-ink">{v}</dd>
                  </div>
                ))}
            </dl>

            {submit.error && <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{submit.error}</p>}

            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => setStep('details')} disabled={submit.busy}>
                Back
              </Button>
              <Button onClick={submitContribution} disabled={submit.busy} className="flex-1" size="lg">
                {submit.busy ? 'Submitting…' : form.type === 'monetary' ? 'Continue to payment' : 'Confirm contribution'}
              </Button>
            </div>
          </div>
        )}

        {/* STEP: pay */}
        {step === 'pay' && (
          <PaymentModal
            open
            contributionId={contributionId}
            payment={payment}
            onClose={() => setStep('done')}
            onSuccess={() => setStep('done')}
            onError={() => {}}
          />
        )}

        {/* STEP: done */}
        {step === 'done' && (
          <div className="card mt-8 animate-fade-up p-8 text-center sm:p-10">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-500">
              <PartyPopper className="h-8 w-8" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">Contribution recorded!</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-mauve">
              {form.type === 'monetary'
                ? 'Payment verified — your contribution is complete and points have been added to your service record.'
                : 'The NSS team will coordinate collection and verify your contribution. You can track everything below.'}
            </p>
            <ol className="mx-auto mt-6 max-w-sm space-y-2.5 text-left text-sm text-ink/70">
              {(form.type === 'physical'
                ? ['Team schedules your pickup (or you drop off)', 'Volunteer receives the items', 'NSS verifies — points land on your record']
                : form.type === 'volunteer'
                  ? ['The team assigns you to a shift', 'After your shift, the organiser verifies you', 'Points land on your record']
                  : ['Done — payment verified instantly', 'Points are already on your record']
              ).map((t, i) => (
                <li key={t} className="flex items-start gap-3 rounded-xl bg-ink-50 px-4 py-3">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent-600 font-mono text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  {t}
                </li>
              ))}
            </ol>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button to={`/campaigns/${slug}/status`} size="lg">
                Track my contribution
              </Button>
              <Button to="/student" variant="outline" size="lg">
                Go to dashboard
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
