const Image = require('../models/Image');
const env = require('../config/env');

/**
 * Where the platform's photos actually live.
 *
 * Cloudinary is the production store: the free tier gives 25 GB of storage
 * and 25 GB/month of delivery — years of event photos and donor snapshots
 * from a campus of students — and it keeps MongoDB Atlas (512 MB free) for
 * real data: events, registrations, pledges. Photos never touch the
 * database's document budget again.
 *
 * The service degrades in two places, on purpose:
 *   1. No CLOUDINARY_* credentials (local dev, PR previews) → the original
 *      Mongo-backed /api/images/:id store, so the platform works end-to-end
 *      with zero configuration.
 *   2. Cloudinary call fails mid-upload (network, quota, typo'd secret) →
 *      loud warning, then Mongo fallback. A student's pledge must never fail
 *      because an image CDN hiccuped; the photo just lives closer to home.
 */
let cloudinary = null;
if (env.CLOUDINARY_ENABLED) {
  cloudinary = require('cloudinary').v2;
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Stores one already-compressed image and returns its public URL.
 *
 * @param {object}   pieces
 * @param {string}   pieces.dataUrl     data:image/... payload from the browser
 * @param {Buffer}   pieces.buffer      the decoded bytes (validated by the caller)
 * @param {string}   pieces.contentType image/jpeg | image/png | image/webp
 * @param {string}   pieces.filename    human label for the asset
 * @param {string|null} pieces.uploadedBy user id, or null for public donors
 * @returns {Promise<{ imageUrl: string, storage: 'cloudinary'|'mongo', id: string }>}
 */
async function storeImage({ dataUrl, buffer, contentType, filename = 'image', uploadedBy = null }) {
  if (cloudinary) {
    try {
      const res = await cloudinary.uploader.upload(dataUrl, {
        folder: 'nss-mmmut',
        resource_type: 'image',
      });
      // f_auto/q_auto ride on the DELIVERY url instead of being baked into
      // the asset: every visitor then gets the right format and quality for
      // their device, which stretches the free tier's bandwidth allowance a
      // long way. (`.../upload/v123/x.jpg` → `.../upload/f_auto,q_auto/v123/x.jpg`)
      const imageUrl = String(res.secure_url || '').replace('/upload/', '/upload/f_auto,q_auto');
      if (!imageUrl) throw new Error('Cloudinary returned no secure_url');
      return { imageUrl, storage: 'cloudinary', id: res.public_id };
    } catch (err) {
      console.warn(`[images] Cloudinary upload failed (${err.message}) — storing in MongoDB instead`);
    }
  }

  const doc = await Image.create({
    filename: String(filename).slice(0, 120),
    contentType,
    size: buffer.length,
    uploadedBy,
    data: buffer,
  });
  return { imageUrl: `/api/images/${doc._id}`, storage: 'mongo', id: doc._id };
}

module.exports = { storeImage, cloudinaryEnabled: Boolean(cloudinary) };