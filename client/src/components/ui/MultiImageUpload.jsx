import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { compressAndUpload } from './ImageUploadField';

/**
 * Many-photos-uploader for events. Each file is compressed in the browser and
 * stored through the platform's image store; thumbnails are cropped only for
 * the grid — the event page shows every photo in full through its lightbox.
 */
export default function MultiImageUpload({ label = 'Photos', value = [], onChange, hint, max = 12 }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleFiles(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const usable = files.filter((f) => f.type.startsWith('image/'));
    if (!usable.length) {
      setError('Please pick image files (JPG/PNG/WebP).');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const urls = [];
      for (const file of usable) {
        urls.push(await compressAndUpload(file));
      }
      onChange([...(value || []), ...urls].slice(0, max));
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  const full = (value || []).length >= max;

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-ink">
        {label} <span className="font-normal text-mauve">({(value || []).length}/{max})</span>
      </p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {(value || []).map((src, i) => (
          <div key={`${src}-${i}`} className="group relative aspect-[4/3] overflow-hidden rounded border border-lavender/60 bg-ink-50">
            <img src={src} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              aria-label="Remove photo"
              className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink-900/70 text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 hover:bg-red-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {!full && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="grid aspect-[4/3] place-items-center rounded border border-dashed border-lavender bg-white text-mauve transition hover:border-indigo hover:text-indigo disabled:opacity-60"
          >
            {busy ? (
              <span className="flex flex-col items-center gap-1.5">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="font-mono text-[9px] uppercase tracking-widest">Adding…</span>
              </span>
            ) : (
              <span className="flex flex-col items-center gap-1.5">
                <ImagePlus className="h-5 w-5" />
                <span className="font-mono text-[9px] uppercase tracking-widest">Add photo</span>
              </span>
            )}
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
      {hint && !error && <p className="mt-2 text-xs text-mauve">{hint}</p>}
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />
    </div>
  );
}