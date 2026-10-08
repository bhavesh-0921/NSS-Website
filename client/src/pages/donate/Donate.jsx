import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, BadgeIndianRupee, Camera, CheckCircle2, IndianRupee,
  Loader2, PartyPopper, Package, Receipt as ReceiptIcon, ShieldCheck, X,
} from 'lucide-react';
import useApi from '../../hooks/useApi';
import { donationApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import { Field, Input, Textarea } from '../../components/ui/Form';
import { LoadingState, ErrorState } from '../../components/ui/States';
import { normalizeIndianMobile } from '../../lib/whatsapp';
import { validatePledge } from '../../lib/donationValidation';
import { compressImageFile } from '../../lib/image';
import { inr } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import DonationPayment from '../../components/donation/DonationPayment';
import VolunteerBlock from '../../components/donation/VolunteerBlock';

const TYPE_CARDS = [
  {
    key: 'monetary',
    icon: IndianRupee,
    title: 'Contribute money',
    text: 'Any amount you choose, paid online through a secure gateway.',
  },
  {
    key: 'items',
    icon: Package,
    title: 'Contribute stationery',
    text: 'Notebooks, pens, geometry boxes — anything a schoolchild needs.',
  },
];

const EMPTY_DONOR = { name: '', branch: '', rollNo: '', mobile: '', email: '' };
const EMPTY_VOLUNTEER = { name: '', branch: '', rollNo: '', mobile: '' };
const STEPS = ['Type', 'Details', 'Review', 'Done'];

export default function Donate() {
  const { slug } = useParams();
  const { data, loading, error, refetch } = useApi(() => donationApi.config(slug), [slug]);
  const { user, loading: authLoading } = useAuth();

  const [step, setStep] = useState('type'); // type → details → review → pay → done
  const [type, setType] = useState(null);
  const [donor, setDonor] = useState(EMPTY_DONOR);
  const [volunteer, setVolunteer] = useState(EMPTY_VOLUNTEER);
  const [withVolunteer, setWithVolunteer] = useState(false);
  const [amount, setAmount] = useState('');
  const [itemsText, setItemsText] = useState('');
  const [itemCount, setItemCount] = useState('');
  // A photo of what the student is giving. Compressed in the browser to a
  // data URL — it only travels to the server with the pledge itself.
  const [itemPhoto, setItemPhoto] = useState('');
  const [photo, setPhoto] = useState({ busy: false, error: null });
  const photoInputRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [submit, setSubmit] = useState({ busy: false, error: null });
  const [payment, setPayment] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [showErrors, setShowErrors] = useState(false);

  // Pledging requires sign-in, so the donor's own details can be prefilled
  // from their account — they only type what the login doesn't know.
  // Identity (the email) is stamped server-side from the same session.
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (user && !prefilled) {
      setDonor((d) => ({
        ...d,
        name: d.name || user.name || '',
        branch: d.branch || user.branch || '',
        rollNo: d.rollNo || user.studentId || '',
        email: user.email || d.email,
      }));
      setPrefilled(true);
    }
  }, [user, prefilled]);

  const stats = data?.stats;

  // Clear stale messages as the donor moves between steps, so an error from the
  // previous step never appears to belong to the current one.
  useEffect(() => {
    setErrors({});
    setSubmit({ busy: false, error: null });
  }, [step, type]);

  if (loading) return <LoadingState label="Loading contribution drive…" />;
  if (error) {
    return (
      <div className="container-page py-16">
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const cfg = data.donation || {};
  const acceptsMoney = cfg.acceptsMoney !== false;
  const acceptsItems = cfg.acceptsItems !== false;
  const choices = [acceptsMoney && TYPE_CARDS[0], acceptsItems && TYPE_CARDS[1]].filter(Boolean);

  const setDonorField = (key, value) => setDonor((d) => ({ ...d, [key]: value }));

  function validateNow() {
    const found = validatePledge(
      { type, donor, volunteer: withVolunteer ? volunteer : EMPTY_VOLUNTEER, amount, itemsText, itemCount, itemPhoto },
      cfg
    );
    setErrors(found);
    // reveal every bad field at once rather than one per submit attempt
    setShowErrors(true);
    return Object.keys(found).length === 0;
  }

  function goDetails() {
    setSubmit({ busy: false, error: null });
    setStep('details');
  }

  function goReview() {
    if (!validateNow()) {
      setSubmit({ busy: false, error: 'Please correct the highlighted fields.' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * The student's photo of their items. Compression happens here, in the
   * browser — the file is scaled to 1600px and re-encoded as JPEG before it
   * is held in memory, so a 6 MB camera shot ships as a few hundred KB with
   * the pledge itself.
   */
  async function handlePhotoFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhoto({ busy: false, error: 'Please pick an image file (JPG/PNG/WebP).' });
      return;
    }
    setPhoto({ busy: true, error: null });
    try {
      const dataUrl = await compressImageFile(file);
      setItemPhoto(dataUrl);
      setPhoto({ busy: false, error: null });
    } catch (err) {
      setPhoto({ busy: false, error: err.message || 'Could not read that photo.' });
    }
  }

  async function submitPledge() {
    setSubmit({ busy: true, error: null });
    const body = {
      type,
      donor: {
        name: donor.name.trim(),
        branch: donor.branch.trim(),
        rollNo: donor.rollNo.trim(),
        mobile: normalizeIndianMobile(donor.mobile),
        email: donor.email.trim(),
      },
      volunteer: withVolunteer
        ? {
            name: volunteer.name.trim(),
            branch: volunteer.branch.trim(),
            rollNo: volunteer.rollNo.trim(),
            mobile: normalizeIndianMobile(volunteer.mobile),
          }
        : {},
    };
    if (type === 'monetary') body.amount = Number(amount);
    else {
      body.itemsText = itemsText.trim();
      if (String(itemCount).trim()) body.itemCount = Number(itemCount);
      if (itemPhoto) body.imageDataUrl = itemPhoto;
    }

    try {
      const r = await donationApi.pledge(slug, body);
      setReceipt(r.donation);
      if (type === 'monetary' && r.payment) {
        setPayment({
          ...r.payment,
          reference: r.donation.reference,
          // razorpay prefill — purely a convenience for the donor
          pname: donor.name.trim(),
          pemail: donor.email.trim(),
          pcontact: normalizeIndianMobile(donor.mobile),
        });
        setStep('pay');
      } else {
        setStep('done');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setSubmit({ busy: false, error: e.message });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const stepIndex = { type: 0, details: 1, review: 2, pay: 3, done: 4 }[step];
  const firstName = receipt?.donor?.name?.split(' ')[0] || '';

  return (
    <div className="bg-paper py-12 sm:py-16">
      <div className="container-page max-w-3xl">
        <Link to={`/events/${slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> {data.event.title}
        </Link>

        <header className="mt-5 border-b border-ink/10 pb-8">
          <p className="eyebrow">{data.event.title}</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
            {cfg.headline || 'Give what you can.'}
          </h1>
          {cfg.intro && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink/70">{cfg.intro}</p>}
        </header>

        {stats && stats.donors > 0 && <DonationCounters stats={stats} />}

        {/* No anonymous pledges: identity comes from the sign-in, so every
            contribution on this page can be traced to a real student. */}
        {!authLoading && !user && step !== 'done' && (
          <div className="card mt-8 animate-fade-up p-6 text-center sm:p-8">
            <h2 className="font-display text-xl font-bold text-ink">Sign in to contribute</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-mauve">
              Pledges are tied to your MMMUT account so nobody can file one in your name. Sign in once — your
              name, branch and roll number are filled in automatically.
            </p>
            <Button to={`/login?next=${encodeURIComponent(`/events/${slug}/donate`)}`} className="mt-5" size="lg">
              Sign in with MMMUT account
            </Button>
            <p className="mt-4 text-sm text-ink/55">
              Already contributed?{' '}
              <Link
                to={`/events/${slug}/donate/status`}
                className="font-semibold text-accent-700 underline decoration-accent-600/30 underline-offset-4 hover:decoration-accent-600"
              >
                Check your pledge status
              </Link>{' '}
              using your reference number and mobile.
            </p>
          </div>
        )}

        <ol className="mt-8 flex flex-wrap items-center gap-2 text-xs font-bold" aria-label="Progress">
          {STEPS.map((label, i) => {
            const state = i < stepIndex ? 'done' : i === Math.min(stepIndex, 3) ? 'current' : 'todo';
            return (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={`flex items-center gap-2 rounded px-3.5 py-1.5 ${
                    state === 'done'
                      ? 'bg-emerald-50 text-emerald-700'
                      : state === 'current'
                        ? 'bg-accent-600 text-white'
                        : 'bg-ink-50 text-mauve/70'
                  }`}
                >
                  {state === 'done' && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {label}
                </span>
                {i < STEPS.length - 1 && <ArrowRight className="h-3 w-3 text-mauve/40" />}
              </li>
            );
          })}
        </ol>

        {/* The photo picker lives outside the step conditionals so the chosen
            file survives Back/Review navigation. */}
        <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoFile} />

        {/* STEP: choose what to give */}
        {!authLoading && user && step === 'type' && (
          <div className="mt-8 animate-fade-up">
            <div className="grid gap-5 sm:grid-cols-2">
              {choices.map((c) => (
                <button
                  key={c.key}
                  onClick={() => { setType(c.key); goDetails(); }}
                  className="group card p-6 text-left transition hover:border-accent-600"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-accent-600 text-white">
                    <c.icon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 font-display text-lg font-bold text-ink">{c.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-mauve">{c.text}</p>
                </button>
              ))}
            </div>

            <p className="mt-8 border-t border-ink/10 pt-6 text-sm leading-relaxed text-ink/55">
              Already contributed?{' '}
              <Link
                to={`/events/${slug}/donate/status`}
                className="font-semibold text-accent-700 underline decoration-accent-600/30 underline-offset-4 hover:decoration-accent-600"
              >
                Check your pledge status
              </Link>{' '}
              using your reference number and mobile.
            </p>
          </div>
        )}

        {/* STEP: donor details */}
        {!authLoading && user && step === 'details' && (
          <div className="card mt-8 animate-fade-up p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-ink">Your details</h2>
            <p className="mt-1.5 text-sm text-mauve">
              Used only to confirm your contribution and arrange collection — never shared outside the cell.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required error={showErrors && errors.name}>
                <Input
                  value={donor.name}
                  onChange={(e) => setDonorField('name', e.target.value)}
                  placeholder="As printed on your ID card"
                  autoComplete="name"
                  className={showErrors && errors.name ? 'border-red-400' : ''}
                />
              </Field>
              <Field label="Branch" required error={showErrors && errors.branch}>
                <Input
                  value={donor.branch}
                  onChange={(e) => setDonorField('branch', e.target.value)}
                  placeholder="e.g. Computer Science & Engineering"
                  className={showErrors && errors.branch ? 'border-red-400' : ''}
                />
              </Field>
              <Field label="Roll number" required error={showErrors && errors.rollNo}>
                <Input
                  value={donor.rollNo}
                  onChange={(e) => setDonorField('rollNo', e.target.value)}
                  placeholder="Enter your roll number"
                  className={showErrors && errors.rollNo ? 'border-red-400' : ''}
                />
              </Field>
              <Field
                label="Mobile number"
                required
                hint="Your collection reminder is sent on WhatsApp to this number."
                error={showErrors && errors.mobile}
              >
                <Input
                  value={donor.mobile}
                  onChange={(e) => setDonorField('mobile', e.target.value)}
                  placeholder="10-digit mobile number"
                  inputMode="tel"
                  autoComplete="tel-national"
                  className={showErrors && errors.mobile ? 'border-red-400' : ''}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field
                  label="Email address"
                  required
                  hint="Taken from your sign-in — this is what ties the pledge to you."
                  error={showErrors && errors.email}
                >
                  <Input
                    value={donor.email}
                    disabled
                    placeholder="you@example.com"
                    type="email"
                    autoComplete="email"
                    className={`bg-ink-50 ${showErrors && errors.email ? 'border-red-400' : ''}`}
                  />
                </Field>
              </div>
            </div>

            {/* what they are giving */}
            {type === 'monetary' && (
              <div className="mt-8 border-t border-lavender/50 pt-6">
                <Field label="Contribution amount" required>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {(cfg.suggestedAmounts?.length ? cfg.suggestedAmounts : [100, 200, 500, 1000]).map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAmount(String(a))}
                        className={`rounded border py-2.5 font-mono text-xs font-medium transition ${
                          String(amount) === String(a)
                            ? 'border-accent-600 bg-accent-600 text-white'
                            : 'border-lavender/60 bg-white text-ink hover:border-accent-600'
                        }`}
                      >
                        {inr(a)}
                      </button>
                    ))}
                  </div>
                </Field>
                <div className="mt-4">
                  <Field
                    label="Or enter any amount"
                    hint={`Between ${inr(cfg.minAmount ?? 10)} and ${inr(cfg.maxAmount ?? 100000)}`}
                    error={showErrors && errors.amount}
                  >
                    <div className="relative">
                      <BadgeIndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mauve/60" />
                      <Input
                        value={amount}
                        onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="Amount in ₹"
                        inputMode="numeric"
                        className={`pl-10 ${showErrors && errors.amount ? 'border-red-400' : ''}`}
                      />
                    </div>
                  </Field>
                </div>
                <p className="mt-4 rounded border border-ink/10 bg-ink-50 p-4 text-xs leading-relaxed text-mauve">
                  Every rupee goes towards buying materials for students who need them. Contributors are never ranked by amount and
                  never listed publicly without permission.
                </p>
              </div>
            )}

            {type === 'items' && (
              <div className="mt-8 border-t border-lavender/50 pt-6">
                <Field
                  label={cfg.itemsLabel || 'Stationery items'}
                  required
                  hint="Describe the items in your own words — a rough list is fine."
                  error={showErrors && errors.itemsText}
                >
                  <Textarea
                    rows={4}
                    value={itemsText}
                    onChange={(e) => setItemsText(e.target.value)}
                    placeholder={cfg.itemsPlaceholder || 'e.g. 20 notebooks, 15 pens, 10 geometry boxes'}
                    className={showErrors && errors.itemsText ? 'border-red-400' : ''}
                  />
                </Field>
                <div className="mt-4">
                  <Field
                    label="Roughly how many items in total? (optional)"
                    hint="Helps us plan storage and transport. An estimate is fine."
                    error={showErrors && errors.itemCount}
                  >
                    <Input
                      value={itemCount}
                      onChange={(e) => setItemCount(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="e.g. 45"
                      inputMode="numeric"
                      className={showErrors && errors.itemCount ? 'border-red-400' : ''}
                    />
                  </Field>
                </div>

                <div className="mt-6 border-t border-lavender/50 pt-5">
                  <Field
                    label="Photo of your items"
                    required
                    hint="At least one photo is needed so the team can verify the items before allotting a handover slot. It is compressed right here in your browser before upload — a few hundred KB, no app, no login."
                    error={photo.error || (showErrors && errors.itemPhoto)}
                  >
                    <div className="flex items-start gap-4">
                      {itemPhoto && (
                        <img
                          src={itemPhoto}
                          alt="Your contributed items"
                          className="h-24 w-32 shrink-0 border border-ink/10 bg-ink-50 object-contain"
                        />
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          disabled={photo.busy}
                          className="inline-flex items-center gap-2 rounded border border-lavender bg-white px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-indigo hover:text-indigo disabled:opacity-60"
                        >
                          {photo.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                          {photo.busy ? 'Compressing…' : itemPhoto ? 'Replace photo' : 'Add a photo'}
                        </button>
                        {itemPhoto && (
                          <button
                            type="button"
                            onClick={() => setItemPhoto('')}
                            className="inline-flex items-center gap-2 rounded border border-transparent px-3 py-2.5 text-xs font-semibold text-mauve transition hover:text-red-600"
                          >
                            <X className="h-4 w-4" /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </Field>
                </div>
              </div>
            )}

            <VolunteerBlock
              prompt={cfg.volunteerPrompt}
              enabled={withVolunteer}
              onToggle={setWithVolunteer}
              value={volunteer}
              onChange={setVolunteer}
              errors={showErrors ? errors : {}}
            />

            {submit.error && <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{submit.error}</p>}

            <div className="mt-6 flex gap-3 pt-1">
              <Button variant="outline" onClick={() => setStep('type')}>Back</Button>
              <Button onClick={goReview} className="flex-1" size="lg">
                Review contribution <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP: review & confirm */}
        {!authLoading && user && step === 'review' && (
          <div className="card mt-8 animate-fade-up p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-ink">Review &amp; confirm</h2>
            <dl className="mt-5 divide-y divide-lavender/50 text-sm">
              {[
                ['Contributing', type === 'monetary' ? `${inr(Number(amount))} online` : 'Stationery items'],
                type === 'items' ? ['Items', itemsText] : null,
                type === 'items' && itemCount ? ['Item count', itemCount] : null,
                type === 'items' && itemPhoto ? ['Photo', '1 photo attached'] : null,
                ['Name', donor.name],
                ['Branch', donor.branch],
                ['Roll number', donor.rollNo],
                ['Mobile', donor.mobile],
                ['Email', donor.email],
                withVolunteer && volunteer.name
                  ? ['Volunteer', `${volunteer.name} · ${volunteer.rollNo} · ${volunteer.mobile}`]
                  : null,
              ]
                .filter(Boolean)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-3">
                    <dt className="shrink-0 font-semibold text-mauve/70">{k}</dt>
                    <dd className="text-right font-semibold break-words text-ink">{v}</dd>
                  </div>
                ))}
            </dl>

            <p className="mt-5 flex items-start gap-2 rounded border border-ink/10 bg-ink-50 p-4 text-xs leading-relaxed text-mauve">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {type === 'monetary'
                ? 'The next step opens a secure payment page. Your card details go straight to the payment gateway — we only ever store the transaction reference.'
                : 'Your pledge goes to the NSS team for review. Once approved they allot a date, time and place for handover, and send you the details on WhatsApp.'}
            </p>

            {submit.error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{submit.error}</p>}

            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => setStep('details')} disabled={submit.busy}>
                Back
              </Button>
              <Button onClick={submitPledge} disabled={submit.busy} className="flex-1" size="lg">
                {submit.busy ? 'Submitting…' : type === 'monetary' ? 'Continue to payment' : 'Submit pledge'}
              </Button>
            </div>
          </div>
        )}

        {/* STEP: gateway */}
        {step === 'pay' && receipt && (
          <DonationPayment
            open
            slug={slug}
            reference={receipt.reference}
            payment={payment}
            onSuccess={(d) => { setReceipt(d); setStep('done'); }}
            onCancel={() => setStep('done')}
          />
        )}

        {/* STEP: receipt */}
        {step === 'done' && receipt && (
          <div className="card mt-8 animate-fade-up p-8 text-center sm:p-10">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-500">
              <PartyPopper className="h-8 w-8" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">
              {type === 'monetary' && receipt.payment?.status !== 'paid'
                ? 'Pledge recorded — payment pending'
                : `Thank you, ${firstName}!`}
            </h2>

            <div className="mx-auto mt-5 max-w-sm border border-ink/10 bg-ink-50 p-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-mauve">Your reference</p>
              <p className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">{receipt.reference}</p>
              <p className="mt-3 text-xs leading-relaxed text-mauve">
                Save this reference. Together with your mobile number it lets you check your status at any time.
              </p>
            </div>

            {receipt.payment?.status === 'paid' ? (
              <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-mauve">
                Your payment is confirmed and recorded. A receipt will reach you on the registered number and email.
              </p>
            ) : (
              <ol className="mx-auto mt-6 max-w-sm space-y-2.5 text-left text-sm text-ink/70">
                {[
                  'Our team reviews your pledge',
                  'We allot you a date, time and place',
                  'You get the details on WhatsApp',
                  'Hand over your items — the contribution is then marked received',
                ].map((t, i) => (
                  <li key={t} className="flex items-start gap-3 rounded-xl bg-ink-50 px-4 py-3">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent-600 font-mono text-[10px] font-bold text-white">
                      {i + 1}
                    </span>
                    {t}
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button to={`/events/${slug}/donate/receipt?ref=${receipt.reference}`} variant="outline" size="lg">
                <ReceiptIcon className="h-4 w-4" /> Download my receipt
              </Button>
              <Button to={`/events/${slug}/donate/status?ref=${receipt.reference}`} size="lg">
                Check my status
              </Button>
              <Button to="/events" variant="outline" size="lg">
                Back to events
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Live proof-of-participation strip. Hidden entirely until someone contributes. */
function DonationCounters({ stats }) {
  const cells = [
    ['Contributors', String(stats.donors)],
    ['Raised', inr(stats.fundsRaised)],
    ['Item pledges', String(stats.itemsDonations)],
    ['Items received', String(stats.itemsCollected)],
  ];
  return (
    <div className="mt-6 grid grid-cols-2 border border-ink/10 bg-white sm:grid-cols-4">
      {cells.map(([label, value], i) => (
        <div
          key={label}
          className={`px-4 py-4 sm:border-r sm:border-ink/10 ${i % 2 === 0 ? 'border-r border-ink/10' : ''} ${
            i < 2 ? 'border-b border-ink/10 sm:border-b-0' : ''
          } ${i === 3 ? 'sm:border-r-0' : ''}`}
        >
          <p className="tnum font-display text-xl font-bold text-ink sm:text-2xl">{value}</p>
          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-mauve">{label}</p>
        </div>
      ))}
    </div>
  );
}
