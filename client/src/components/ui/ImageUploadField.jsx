import { useRef, useState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { adminApi } from '../../api/endpoints';
import { compressImageFile } from '../../lib/image';

/**
 * Compress an image file in the browser (canvas → JPEG) so uploads stay
 * well under the server's 4 MB cap, then POST it as a data URL. Returns
 * the served URL: `/api/images/<id>`.
 */
export async function compressAndUpload(file, onProgress) {
  const compressed = await compressImageFile(file);
  onProgress?.('Uploading…');
  const res = await adminApi.uploadImage(compressed, file.name || 'photo.jpg');
  onProgress?.('Done');
  return res.imageUrl;
}

/**
 * Reusable field: pick a photo → it compresses → uploads → preview shows.
 * Used by Photos & Gallery, Site Content and the event form.
 */
export default function ImageUploadField({ label = 'Photo', value, onChange, hint, aspect = 'aspect-video' }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState(null);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (JPG/PNG/WebP).');
      return;
    }
    setError(null);
    setBusy(true);
    setProgress('Processing…');
    try {
      const url = await compressAndUpload(file, setProgress);
      onChange(url);
      setProgress('');
    } catch (err) {
      setError(err.message || 'Upload failed');
      setProgress('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {label && <p className="mb-2 text-sm font-semibold text-ink">{label}</p>}
      <div className="flex items-start gap-4">
        {/* object-contain, not cover: the preview must show the WHOLE frame
            exactly as it will appear, letterboxed — cropping here is what
            made portrait uploads look broken before they ever shipped. */}
        <div className={`w-40 shrink-0 overflow-hidden rounded-xl border border-lavender/60 bg-ink-50 ${aspect}`}>
          {value ? (
            <img src={value} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="grid h-full w-full place-items-center font-mono text-[10px] uppercase tracking-widest text-mauve/60">
              No image
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full border border-lavender bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-ink-50 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? 'Working…' : value ? 'Replace photo' : 'Upload photo'}
          </button>
          {progress && <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-mauve">{progress}</p>}
          {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
          {hint && !error && !progress && <p className="mt-2 text-xs text-mauve">{hint}</p>}
          {value && (
            <input
              className="mt-2 w-full rounded border border-lavender bg-white px-3 py-2 font-mono text-[11px] text-mauve"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              aria-label="Image URL"
            />
          )}
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}
