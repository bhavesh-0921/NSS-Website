/**
 * In-browser photo compression.
 *
 * Photos arrive from phones at 3–8 MB, which is far too heavy to ship to the
 * API (and impossible on the free-tier DB's document budget). Canvas does the
 * work here instead: the longest edge is capped and the result is re-encoded
 * as JPEG, which reliably lands a 1600px photo at 150–400 KB with no visible
 * loss at web sizes. No library, no server round-trip, nothing leaves the
 * device until the caller decides to upload the data URL it gets back.
 */
export async function compressImageFile(file, { maxDimension = 1600, quality = 0.82 } = {}) {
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