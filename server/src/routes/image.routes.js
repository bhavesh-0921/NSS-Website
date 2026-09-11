const router = require('express').Router();
const Image = require('../models/Image');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logAudit } = require('../services/audit.service');

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB hard cap on any stored image

// Serve a stored photo. Immutable URLs (the document never changes), so a
// long-lived public cache is safe and keeps 1.5k visitors cheap to serve.
router.get('/:id', asyncHandler(async (req, res) => {
  const doc = await Image.findById(req.params.id).select('contentType data size');
  if (!doc) throw ApiError.notFound('Image not found');
  res.set('Content-Type', doc.contentType || 'application/octet-stream');
  res.set('Content-Length', doc.size);
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(doc.data);
}));

// Upload (admin/coordinator only). Body: { dataUrl, filename? } — a data URL
// produced by the browser (already canvas-compressed on the client side).
router.post('/', requireAuth, requireRole('admin', 'coordinator'), asyncHandler(async (req, res) => {
  const { dataUrl, filename } = req.body || {};
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw ApiError.badRequest('Send an image as a data URL (data:image/...)');
  }
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw ApiError.badRequest('Unsupported image format');
  const contentType = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) throw ApiError.badRequest('Empty image');
  if (buffer.length > MAX_BYTES) throw ApiError.badRequest('Image too large — keep it under 4 MB');

  const doc = await Image.create({
    filename: (filename || 'image').slice(0, 120),
    contentType,
    size: buffer.length,
    uploadedBy: req.user._id,
    data: buffer,
  });
  await logAudit({
    actor: req.user._id,
    action: 'image.upload',
    entityType: 'image',
    entityId: doc._id,
    newState: { filename: doc.filename, size: doc.size },
  });
  res.status(201).json({ id: doc._id, imageUrl: `/api/images/${doc._id}`, size: doc.size });
}));

module.exports = router;
