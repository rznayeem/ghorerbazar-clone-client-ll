import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import { Coupon } from './coupon.model.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';

const router = Router();

// GET /api/v1/coupons/public (For customer /promo/coupons page)
router.get(
  '/public',
  catchAsync(async (_req, res) => {
    const now = new Date();
    const coupons = await Coupon.find({
      isDeleted: false,
      status: 'active',
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .sort('-createdAt')
      .lean();
    sendResponse(res, { statusCode: 200, success: true, data: coupons });
  }),
);

// POST /api/v1/coupons/validate
router.post(
  '/validate',
  catchAsync(async (req, res) => {
    const { code, subtotal = 0 } = req.body;
    if (!code) throw new AppError(400, 'Please enter a coupon code');
    const cp = await Coupon.findOne({
      code: String(code).toUpperCase().trim(),
      isDeleted: false,
      status: 'active',
    });
    if (!cp) throw new AppError(404, 'Invalid or inactive coupon code');
    if (cp.expiresAt && cp.expiresAt.getTime() < Date.now()) {
      throw new AppError(400, 'This coupon has expired');
    }
    if (cp.usageLimit > 0 && cp.usedCount >= cp.usageLimit) {
      throw new AppError(400, 'This coupon has reached its usage limit');
    }
    if (Number(subtotal) < cp.minOrderAmount) {
      throw new AppError(400, `Minimum order amount of ৳${cp.minOrderAmount} required for this coupon`);
    }

    let discount =
      cp.discountType === 'percentage'
        ? Math.round((Number(subtotal) * cp.discountValue) / 100)
        : Math.min(Number(subtotal), cp.discountValue);
    if (cp.maxDiscountAmount && discount > cp.maxDiscountAmount) {
      discount = cp.maxDiscountAmount;
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: `Coupon ${cp.code} applied! You saved ৳${discount}`,
      data: { code: cp.code, discountType: cp.discountType, discountValue: cp.discountValue, discount },
    });
  }),
);

// Admin CRUD
router.get(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (_req, res) => {
    const coupons = await Coupon.find({ isDeleted: false }).sort('-createdAt').lean();
    sendResponse(res, { statusCode: 200, success: true, data: coupons });
  }),
);

router.post(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const payload = { ...req.body, code: String(req.body.code || '').toUpperCase().trim() };
    if (!payload.code) throw new AppError(400, 'Coupon code is required');
    const created = await Coupon.create(payload);
    sendResponse(res, { statusCode: 201, success: true, message: 'Coupon created', data: created });
  }),
);

router.put(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const payload = { ...req.body };
    if (payload.code) payload.code = String(payload.code).toUpperCase().trim();
    const updated = await Coupon.findOneAndUpdate({ _id: req.params.id, isDeleted: false }, payload, { new: true });
    if (!updated) throw new AppError(404, 'Coupon not found');
    sendResponse(res, { statusCode: 200, success: true, message: 'Coupon updated', data: updated });
  }),
);

router.delete(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    await Coupon.findByIdAndUpdate(req.params.id, { isDeleted: true });
    sendResponse(res, { statusCode: 200, success: true, message: 'Coupon deleted' });
  }),
);

export const couponRoutes = router;
