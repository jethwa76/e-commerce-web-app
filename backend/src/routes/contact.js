const router = require('express').Router();
const ContactMessage = require('../models/ContactMessage');
const { protect, allow, requireDatabase, asyncHandler } = require('../middleware/auth');
const { contactSchema } = require('../validators/schemas');
const { isValidObjectId } = require('../utils/sanitize');
const { ApiError } = require('../utils/apiError');

router.post(
  '/',
  requireDatabase,
  asyncHandler(async (req, res) => {
    const data = contactSchema.parse(req.body);
    const saved = await ContactMessage.create(data);
    res.status(201).json({
      success: true,
      message: 'Thanks for reaching out! Our team will respond within 1 business day.',
      data: { id: saved._id },
    });
  })
);

router.get(
  '/',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (_req, res) => {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, data: { messages } });
  })
);

router.patch(
  '/:id',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid message ID.');
    const allowed = ['NEW', 'READ', 'RESOLVED'];
    const status = String(req.body.status || '').toUpperCase();
    if (!allowed.includes(status)) throw new ApiError(422, 'Invalid status value.');
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) throw new ApiError(404, 'Message not found.');
    res.json({ success: true, message: 'Message updated.', data: { message: updated } });
  })
);

module.exports = router;
