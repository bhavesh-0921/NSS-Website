/**
 * In-browser photo compression.
 *
 * Photos arrive from phones at 3–8 MB, which is far too heavy to ship to the
 * API (and impossible on the free-tier DB's document budget). Canvas does the
 * work here instead: the longest edge is capped and the result is re-encoded
 * as JPEG, which reliably lands a 1600px photo at 150–400 KB with no visible
 * loss at web sizes. No library, no server round-trip, nothing leaves the
 * device until the caller decides to upload the data URL it gets back.
 *
 * This is the single funnel every uploader in the app goes through (donation
 * pledge photo, admin event/gallery/report images), so the 15 MB source cap
 * below protects all of them at once. The server enforces its own final caps
 * (1 MB for pledge photos, 4 MB for admin uploads) as backstop.
 */
export async function compressImageFile(file, { maxDimension = 1600, quality = 0.82 } = {}) {
  // Hard stop BEFORE the browser even reads the bytes: anything above 15 MB
  // is a RAW burst, a video renamed to .jpg, or an accident — a phone camera
  // shot tops out around 8 MB. The canvas pass below squeezes a normal photo
  // to a few hundred KB, so this cap only ever bites genuine junk.
  const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
  if (file && typeof file.size === 'number' && file.size > MAX_SOURCE_BYTES) {
    throw new Error('That file is too large — please pick a photo under 15 MB (a normal camera shot is 3–8 MB).');
  }
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Not a readable image'));
    image.src = dataUrl;
  });

  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}