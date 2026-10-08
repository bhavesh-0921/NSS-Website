import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import ImageUploadField from '../../components/ui/ImageUploadField';
import MultiImageUpload from '../../components/ui/MultiImageUpload';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ErrorState, LoadingState } from '../../components/ui/States';

/**
 * Preset categories. "Donation" replaces the old catch-all "Other" — the cell
 * now runs AAYANSH-style drives as a first-class type. Anything not on this
 * list (including "Other" on legacy events) is edited through the typed
 * custom slot instead of being silently bucketed.
 */
const CATEGORIES = ['Blood Donation', 'Donation', 'Environment', 'Cleanliness', 'Health', 'Education', 'Awareness', 'Orientation', 'Cultural'];
const CUSTOM_CATEGORY = '__custom__';
const IMAGES = [
  { v: '/images/event-blood.jpg', l: 'Blood / medical' },
  { v: '/images/event-plantation.jpg', l: 'Plantation' },
  { v: '/images/event-cleanliness.jpg', l: 'Cleanliness' },
  { v: '/images/event-rally.jpg', l: 'Rally / awareness' },
  { v: '/images/event-teaching.jpg', l: 'Teaching' },
  { v: '/images/event-health.jpg', l: 'Health camp' },
  { v: '/images/event-literacy.jpg', l: 'Digital literacy' },
  { v: '/images/event-plastic.jpg', l: 'Plastic-free' },
  { v: '/images/about-team.jpg', l: 'Team' },
  { v: '/images/hero-aayansh.jpg', l: 'Donations' },
  { v: '/images/hero-welcome.jpg', l: 'Volunteers' },
  { v: '/images/goonj.jpg', l: 'Event / celebration' },
];

const toLocalInput = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};

// Mirrors the server defaults, so ticking the box produces a complete, valid
// donation config instead of a half-filled one the API would reject.
const DONATION_DEFAULT = {
  enabled: true,
  headline: 'Give what you can — money or materials.',
  intro: '',
  acceptsMoney: true,
  minAmount: 10,
  maxAmount: 100000,
  suggestedAmounts: [100, 250, 500, 1000],
  acceptsItems: true,
  itemsLabel: 'Stationery items',
  itemsPlaceholder: 'e.g. 20 notebooks, 15 pens, 10 geometry boxes',
  collectionPlaces: [],
  collectionWindows: [],
  volunteerPrompt: 'A student volunteer who encouraged you? (optional)',
  receiptNote: '',
};

const EMPTY = {
  title: '', category: 'Education', startDate: '', endDate: '', location: 'MMMUT Campus, Gorakhpur',
  capacity: 0, image: '/images/hero-welcome.jpg', cardImage: '', bannerImage: '', gallery: [], description: '', longDescription: '', whyItMatters: '',
  whatStudentsDo: '', whoCanParticipate: 'All MMMUT students', registrationOpen: true, showRegistrationButton: true, registrationDeadline: '',
};

export default function AdminEventForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { data, loading: loadingEvent, error: loadError } = useApi(
    () => (editing ? adminApi.events().then((r) => ({ event: r.items.find((e) => e._id === id) })) : Promise.resolve({ event: null })),
    [id]
  );
  const [form, setForm] = useState(null);
  const [save, setSave] = useState({ busy: false, error: null });

  if (editing && loadingEvent) return <LoadingState label="Loading event…" />;
  if (editing && loadError) return <ErrorState error={loadError} />;

  const f = form || (data?.event
    ? {
        ...EMPTY,
        ...data.event,
        startDate: toLocalInput(data.event.startDate),
        endDate: toLocalInput(data.event.endDate),
        registrationDeadline: toLocalInput(data.event.registrationDeadline),
      }
    : EMPTY);
  const set = (patch) => setForm({ ...f, ...patch });

  async function handleSubmit(e) {
    e.preventDefault();
    setSave({ busy: true, error: null });
    const category = String(f.category || '').trim();
    if (category.length < 2) {
      setSave({ busy: false, error: 'Pick a category, or type a custom one.' });
      return;
    }
    const payload = {
      ...f,
      category,
      capacity: Number(f.capacity) || 0,
      gallery: (f.gallery || []).filter(Boolean),
      startDate: f.startDate ? new Date(f.startDate).toISOString() : '',
      endDate: f.endDate ? new Date(f.endDate).toISOString() : '',
      registrationDeadline: f.registrationDeadline ? new Date(f.registrationDeadline).toISOString() : null,
    };
    if (new Date(payload.endDate) <= new Date(payload.startDate)) {
      setSave({ busy: false, error: 'End must be after start.' });
      return;
    }
    try {
      if (editing) await adminApi.updateEvent(id, payload);
      else await adminApi.createEvent(payload);
      navigate('/admin/events');
    } catch (err) {
      setSave({ busy: false, error: err.message });
    }
  }

  return (
    <div className="max-w-3xl">
      <Link to="/admin/events" className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Events
      </Link>
      <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">{editing ? 'Edit event' : 'Create event'}</h1>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-6 p-6 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required className="sm:col-span-2">
            <Input required value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Blood Donation Drive" />
          </Field>
          <Field label="Category" required>
            {/*
              Preset select plus a typed custom slot. Any value not on the
              preset list (a typed category, or "Other" on a legacy event)
              renders as selected "Custom…" with the raw value below, so the
              admin always sees exactly what will be saved.
            */}
            <Select
              value={CATEGORIES.includes(f.category) ? f.category : CUSTOM_CATEGORY}
              onChange={(e) => set({ category: e.target.value === CUSTOM_CATEGORY ? '' : e.target.value })}
            >
              {!CATEGORIES.includes(f.category) && (
                <option value={CUSTOM_CATEGORY}>
                  {f.category ? `Custom — ${f.category}` : 'Custom — type below…'}
                </option>
              )}
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              {CATEGORIES.includes(f.category) && (
                <option value={CUSTOM_CATEGORY}>Custom — type below…</option>
              )}
            </Select>
            {!CATEGORIES.includes(f.category) && (
              <div className="mt-2">
                <Input
                  value={f.category}
                  onChange={(e) => set({ category: e.target.value })}
                  placeholder="Type your own category, e.g. Tree Plantation"
                  aria-label="Custom category"
                />
              </div>
            )}
          </Field>
          <Field label="Location">
            <Input value={f.location} onChange={(e) => set({ location: e.target.value })} />
          </Field>
          <Field label="Starts" required>
            <Input type="datetime-local" required value={f.startDate} onChange={(e) => set({ startDate: e.target.value })} />
          </Field>
          <Field label="Ends" required>
            <Input type="datetime-local" required value={f.endDate} onChange={(e) => set({ endDate: e.target.value })} />
          </Field>
          <Field label="Capacity (0 = unlimited)">
            <Input type="number" min="0" value={f.capacity} onChange={(e) => set({ capacity: e.target.value })} />
          </Field>
          <Field label="Preset image (optional shortcut — fills the card slot)">
            <Select value={IMAGES.some((i) => i.v === f.cardImage) ? f.cardImage : 'custom'} onChange={(e) => e.target.value !== 'custom' && set({ cardImage: e.target.value })}>
              <option value="custom">Custom / uploaded photo</option>
              {IMAGES.map((i) => (
                <option key={i.v} value={i.v}>{i.l}</option>
              ))}
            </Select>
          </Field>
          {/* ① Directory card — 1200x750 (16:10). The ONLY photo the Events
              tab uses, cropped once around the centre. */}
          <div className="sm:col-span-2">
            <ImageUploadField
              label="① Directory card — 1200 × 750 px (16:10)"
              value={f.cardImage || ''}
              onChange={(url) => set({ cardImage: url })}
              aspect="aspect-[16/10]"
              hint="Events-tab tile. If empty, the legacy cover photo is used as fallback."
            />
          </div>
          {/* ② Detail banner — 2400x900. Phones 16:9, desktops 21:9, always
              centred — keep ALL text/logos inside the middle 1600x600. */}
          <div className="sm:col-span-2">
            <ImageUploadField
              label="② Detail banner — 2400 × 900 px (safe centre 1600 × 600)"
              value={f.bannerImage || ''}
              onChange={(url) => set({ bannerImage: url })}
              aspect="aspect-[21/9]"
              hint="Detail-page hero. Outer ~400 px each side may crop on wide screens."
            />
          </div>
          <div className="sm:col-span-2">
            <ImageUploadField
              label="Legacy cover photo (fallback for both slots)"
              value={f.image}
              onChange={(url) => set({ image: url })}
              aspect="aspect-[16/9]"
              hint="Old single-image field. Used only where the two slots above are empty — safe to leave once both are set."
            />
          </div>
          <div className="sm:col-span-2">
            <MultiImageUpload
              label="Event photos"
              value={f.gallery || []}
              onChange={(urls) => set({ gallery: urls })}
              hint="Everything worth showing from the event. The event page lists them all and opens each one full-size, uncropped."
            />
          </div>
        </div>

        <Field label="Short description" required hint="Shown on event cards.">
          <Textarea required rows={2} value={f.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="About this event (long)">
            <Textarea rows={3} value={f.longDescription} onChange={(e) => set({ longDescription: e.target.value })} />
          </Field>
          <Field label="Why this event matters">
            <Textarea rows={3} value={f.whyItMatters} onChange={(e) => set({ whyItMatters: e.target.value })} />
          </Field>
          <Field label="What students will do">
            <Textarea rows={2} value={f.whatStudentsDo} onChange={(e) => set({ whatStudentsDo: e.target.value })} />
          </Field>
          <Field label="Who can participate">
            <Textarea rows={2} value={f.whoCanParticipate} onChange={(e) => set({ whoCanParticipate: e.target.value })} />
          </Field>
        </div>

        <div className="rounded-2xl border border-lavender/50 bg-ink-50/70 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-3 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={f.registrationOpen}
                onChange={(e) => set({ registrationOpen: e.target.checked })}
                className="h-4 w-4 accent-accent-600"
              />
              Registration open
            </label>
            <label className="flex items-center gap-3 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={f.showRegistrationButton !== false}
                onChange={(e) => set({ showRegistrationButton: e.target.checked })}
                className="h-4 w-4 accent-accent-600"
              />
              Show registration button
            </label>
            <Field label="Registration deadline (optional)">
              <Input type="datetime-local" value={f.registrationDeadline} onChange={(e) => set({ registrationDeadline: e.target.value })} />
            </Field>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-mauve/70">
            Switch the button off once the date and time are fixed and there is nothing to sign up for (donation
            drives hide it automatically). Sign-ups are then refused by the server too, not just hidden.
          </p>
        </div>

        {/* AAYANSH'26 — the donation drive settings. Everything the cell needs to run
            the drive lives here; the pledge list itself is under Admin → Donations. */}
        <div className="space-y-5 rounded-2xl border border-accent-100 bg-accent-50/40 p-5 sm:p-6">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={f.donation?.enabled || false}
              onChange={(e) => set({ donation: { ...DONATION_DEFAULT, ...f.donation, enabled: e.target.checked } })}
              className="mt-0.5 h-4 w-4 shrink-0 accent-accent-600"
            />
            <span>
              <span className="text-sm font-semibold text-ink">This event accepts contributions</span>
              <span className="mt-1 block text-xs leading-relaxed text-mauve">
                Turns this into a contribution drive: a public pledge form (money or items), the pledge desk in the admin
                console, collection slots and WhatsApp reminders. Leave unticked for a normal event.
              </span>
            </span>
          </label>

          {f.donation?.enabled && (
            <div className="space-y-4 border-t border-accent-100 pt-5">
              <Field label="Headline" hint="Shown above the contribution buttons on the event page.">
                <Input
                  value={f.donation.headline || ''}
                  onChange={(e) => set({ donation: { ...f.donation, headline: e.target.value } })}
                  placeholder="e.g. Give what you can — money or materials."
                />
              </Field>
              <Field label="Intro" hint="A sentence or two on where the contributions go.">
                <Textarea
                  rows={2}
                  value={f.donation.intro || ''}
                  onChange={(e) => set({ donation: { ...f.donation, intro: e.target.value } })}
                  placeholder="e.g. Every contribution goes towards study material for students in need across Gorakhpur."
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={f.donation.acceptsMoney !== false}
                    onChange={(e) => set({ donation: { ...f.donation, acceptsMoney: e.target.checked } })}
                    className="h-4 w-4 accent-accent-600"
                  />
                  Accept money
                </label>
                <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={f.donation.acceptsItems !== false}
                    onChange={(e) => set({ donation: { ...f.donation, acceptsItems: e.target.checked } })}
                    className="h-4 w-4 accent-accent-600"
                  />
                  Accept stationery items
                </label>
              </div>

              {f.donation.acceptsMoney !== false && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Minimum amount (₹)">
                    <Input
                      type="number"
                      min="1"
                      value={f.donation.minAmount ?? 10}
                      onChange={(e) => set({ donation: { ...f.donation, minAmount: Number(e.target.value) || 10 } })}
                    />
                  </Field>
                  <Field label="Maximum amount (₹)">
                    <Input
                      type="number"
                      min="1"
                      value={f.donation.maxAmount ?? 100000}
                      onChange={(e) => set({ donation: { ...f.donation, maxAmount: Number(e.target.value) || 100000 } })}
                    />
                  </Field>
                  <Field label="Quick-pick amounts" hint="Comma separated, e.g. 100, 250, 500">
                    <Input
                      value={(f.donation.suggestedAmounts || []).join(', ')}
                      onChange={(e) =>
                        set({
                          donation: {
                            ...f.donation,
                            suggestedAmounts: e.target.value.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0),
                          },
                        })
                      }
                      placeholder="100, 250, 500, 1000"
                    />
                  </Field>
                </div>
              )}

              {f.donation.acceptsItems !== false && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Items label">
                    <Input
                      value={f.donation.itemsLabel || ''}
                      onChange={(e) => set({ donation: { ...f.donation, itemsLabel: e.target.value } })}
                      placeholder="Stationery items"
                    />
                  </Field>
                  <Field label="Items input placeholder">
                    <Input
                      value={f.donation.itemsPlaceholder || ''}
                      onChange={(e) => set({ donation: { ...f.donation, itemsPlaceholder: e.target.value } })}
                      placeholder="e.g. 20 notebooks, 15 pens"
                    />
                  </Field>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Collection places" hint="One per line. One-tap options when allotting a slot.">
                  <Textarea
                    rows={3}
                    value={(f.donation.collectionPlaces || []).join('\n')}
                    onChange={(e) =>
                      set({
                        donation: {
                          ...f.donation,
                          collectionPlaces: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                        },
                      })
                    }
                    placeholder={'NSS Office, Block C\nHostel Gate 2'}
                  />
                </Field>
                <Field label="Collection time windows" hint="One per line. Optional quick-picks.">
                  <Textarea
                    rows={3}
                    value={(f.donation.collectionWindows || []).join('\n')}
                    onChange={(e) =>
                      set({
                        donation: {
                          ...f.donation,
                          collectionWindows: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                        },
                      })
                    }
                    placeholder={'11:00 AM – 2:00 PM\n4:00 PM – 6:00 PM'}
                  />
                </Field>
              </div>

              <Field label="Volunteer prompt" hint="The line above the optional 'who inspired you' block.">
                <Input
                  value={f.donation.volunteerPrompt || ''}
                  onChange={(e) => set({ donation: { ...f.donation, volunteerPrompt: e.target.value } })}
                  placeholder="A student volunteer who encouraged you? (optional)"
                />
              </Field>

              <Field label="Note shown on the receipt" hint="Optional.">
                <Input
                  value={f.donation.receiptNote || ''}
                  onChange={(e) => set({ donation: { ...f.donation, receiptNote: e.target.value } })}
                />
              </Field>
            </div>
          )}
        </div>

        {save.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{save.error}</p>}

        <div className="flex gap-3">
          <Button type="submit" disabled={save.busy} size="lg">
            {save.busy ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </Button>
          <Button to="/admin/events" variant="outline" size="lg">Cancel</Button>
        </div>
      </form>
    </div>
  );
}
