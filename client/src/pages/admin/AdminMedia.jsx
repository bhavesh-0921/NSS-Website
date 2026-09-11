import { useState } from 'react';
import { Camera, Loader2, Star, Trash2 } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { Field, Input } from '../../components/ui/Form';
import { ErrorState, LoadingState } from '../../components/ui/States';

const CATEGORIES = ['General', 'Blood Donation', 'Education', 'Environment', 'Cleanliness', 'Health', 'Awareness', 'Plantation', 'Cultural', 'Campaign', 'Orientation'];

const EMPTY_FORM = { imageUrl: '', title: '', category: 'General', year: '', featured: false, caption: '' };

/**
 * Admin → Photos & Gallery. Uploads go through the browser (compressed) into
 * the platform database and appear on the public gallery and the homepage
 * photo strip — no code changes or redeploys needed.
 */
export default function AdminMedia() {
  const { data, loading, error, refetch } = useApi(() => adminApi.media(), []);
  const [uploadForm, setUploadForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const items = data?.items || [];
  const setForm = (patch) => setUploadForm((f) => ({ ...f, ...patch }));

  async function handleAdd(e) {
    e.preventDefault();
    if (!uploadForm.imageUrl) return setUploadError('Upload a photo first.');
    setBusy(true);
    setUploadError(null);
    try {
      await adminApi.createMedia(uploadForm);
      setUploadForm(EMPTY_FORM);
      refetch();
    } catch (err) {
      setUploadError(err.message || 'Could not save the photo');
    } finally {
      setBusy(false);
    }
  }

  async function toggleFeatured(m) {
    await adminApi.updateMedia(m._id, { featured: !m.featured });
    refetch();
  }

  async function handleDelete(m) {
    if (!window.confirm(`Remove "${m.title}" from the gallery?`)) return;
    await adminApi.deleteMedia(m._id);
    refetch();
  }

  if (loading) return <LoadingState label="Loading gallery…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-bold text-ink">Photos &amp; Gallery</h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-mauve">
        Upload real photographs from your events. Everything published here appears in the public gallery,
        and <strong>featured</strong> photos appear on the homepage photo strip.
      </p>

      <form onSubmit={handleAdd} className="mt-8 rounded-3xl border border-lavender/60 bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-bold text-ink">Add a photo</h2>
        <div className="mt-4 grid gap-5">
          <ImageUploadField
            label="Photo"
            value={uploadForm.imageUrl}
            onChange={(url) => setForm({ imageUrl: url })}
            hint="JPG or PNG — large photos are compressed automatically."
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Title" required>
              <Input required value={uploadForm.title} onChange={(e) => setForm({ title: e.target.value })} placeholder="Blood donation camp — the queue" />
            </Field>
            <Field label="Category">
              <select
                value={uploadForm.category}
                onChange={(e) => setForm({ category: e.target.value })}
                className="w-full rounded-[3px] border border-lavender bg-white px-3 py-2.5 text-sm text-ink"
              >
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Year (e.g. 2026)">
              <Input value={uploadForm.year} onChange={(e) => setForm({ year: e.target.value })} placeholder="2026" />
            </Field>
          </div>
          <Field label="Caption (optional)">
            <Input value={uploadForm.caption} onChange={(e) => setForm({ caption: e.target.value })} placeholder="Shown in the lightbox view" />
          </Field>
          <label className="flex items-center gap-3 text-sm font-semibold text-ink">
            <input type="checkbox" checked={uploadForm.featured} onChange={(e) => setForm({ featured: e.target.checked })} className="h-4 w-4 accent-accent-600" />
            Feature on the homepage photo strip
          </label>
          {uploadError && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{uploadError}</p>}
          <div>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Publish to gallery'}
            </Button>
          </div>
        </div>
      </form>

      <h2 className="mt-12 font-display text-lg font-bold text-ink">Published photos ({items.length})</h2>
      {items.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-lavender bg-white p-10 text-center text-mauve">
          <Camera className="mx-auto h-8 w-8" />
          <p className="mt-3 text-sm">No photos yet — publish your first real photograph to replace the bundled stock set.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {items.map((m) => (
            <div key={m._id} className="flex gap-4 rounded-2xl border border-lavender/60 bg-white p-3 shadow-card">
              <img src={m.imageUrl} alt="" className="h-24 w-24 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{m.title}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-mauve">{m.category}{m.year ? ` · ${m.year}` : ''}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => toggleFeatured(m)}
                    aria-pressed={m.featured}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${m.featured ? 'bg-accent-600 text-white' : 'bg-ink-50 text-mauve hover:bg-lavender/40'}`}
                  >
                    <Star className="h-3.5 w-3.5" /> {m.featured ? 'Featured' : 'Feature'}
                  </button>
                  <button
                    onClick={() => handleDelete(m)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
