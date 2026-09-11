import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ErrorState, LoadingState } from '../../components/ui/States';

const CATEGORIES = ['Blood Donation', 'Environment', 'Cleanliness', 'Health', 'Education', 'Awareness', 'Orientation', 'Cultural', 'Other'];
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

const EMPTY = {
  title: '', category: 'Education', startDate: '', endDate: '', location: 'MMMUT Campus, Gorakhpur',
  capacity: 0, image: '/images/hero-welcome.jpg', description: '', longDescription: '', whyItMatters: '',
  whatStudentsDo: '', whoCanParticipate: 'All MMMUT students', registrationOpen: true, registrationDeadline: '',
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
    const payload = {
      ...f,
      capacity: Number(f.capacity) || 0,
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
            <Select value={f.category} onChange={(e) => set({ category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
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
          <Field label="Preset image (optional shortcut)">
            <Select value={IMAGES.some((i) => i.v === f.image) ? f.image : 'custom'} onChange={(e) => e.target.value !== 'custom' && set({ image: e.target.value })}>
              <option value="custom">Custom / uploaded photo</option>
              {IMAGES.map((i) => (
                <option key={i.v} value={i.v}>{i.l}</option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <ImageUploadField
              label="Event photo"
              value={f.image}
              onChange={(url) => set({ image: url })}
              aspect="aspect-[16/9]"
              hint="Upload a real photo from this event — it's compressed and stored automatically."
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
            <Field label="Registration deadline (optional)">
              <Input type="datetime-local" value={f.registrationDeadline} onChange={(e) => set({ registrationDeadline: e.target.value })} />
            </Field>
          </div>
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
