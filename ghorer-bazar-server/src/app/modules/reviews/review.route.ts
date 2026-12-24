import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import { ProductReview } from './review.model.js';
import { Product } from '../products/product.model.js';
import { SiteSetting } from '../settings/setting.model.js';
import { optionalAuth, verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { triggerClientRevalidation } from '../../lib/revalidateClient.js';

const router = Router();

async function recomputeProductRating(slug: string) {
  const approved = await ProductReview.find({ productSlug: slug, status: 'approved' }).select('rating').lean();
  const count = approved.length;
  const avg = count > 0 ? Number((approved.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : 4.9;
  await Product.updateOne({ slug }, { rating: avg, reviewCount: count });
}

// GET /api/v1/reviews/product/:slug (Public approved reviews)
router.get(
  '/product/:slug',
  catchAsync(async (req, res) => {
    const reviews = await ProductReview.find({ productSlug: req.params.slug, status: 'approved' })
      .sort('-createdAt')
      .lean();
    sendResponse(res, { statusCode: 200, success: true, data: reviews });
  }),
);

// GET /api/v1/reviews/my (Logged-in Customer reviews)
router.get(
  '/my',
  verifyAuth,
  catchAsync(async (req, res) => {
    const reviews = await ProductReview.find({
      $or: [{ userId: req.user!.id }, { authorEmail: req.user!.email }],
    })
      .sort('-createdAt')
      .lean();
    sendResponse(res, { statusCode: 200, success: true, data: reviews });
  }),
);

// POST /api/v1/reviews (Submit product review)
router.post(
  '/',
  optionalAuth,
  catchAsync(async (req, res) => {
    const { productSlug, authorName, authorEmail, rating, title, comment } = req.body;
    if (!productSlug || !comment) throw new AppError(400, 'Product and review comment are required');

    const prod = await Product.findOne({ slug: productSlug, isDeleted: false });
    const shopSetting = await SiteSetting.findOne({ group: 'shop' }).lean();
    const autoApprove = shopSetting?.data?.reviewsAutoApprove !== false;

    const review = await ProductReview.create({
      productId: prod?._id || null,
      productSlug,
      productTitle: prod?.title || productSlug,
      userId: req.user?.id || null,
      authorName: authorName || req.user?.name || 'Customer',
      authorEmail: authorEmail || req.user?.email || '',
      rating: Math.min(5, Math.max(1, Number(rating || 5))),
      title: title || '',
      comment,
      status: autoApprove ? 'approved' : 'pending',
    });

    if (autoApprove) {
      await recomputeProductRating(productSlug);
      void triggerClientRevalidation('products');
    }

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: autoApprove ? 'Review published!' : 'Review submitted for approval',
      data: review,
    });
  }),
);

// Admin Moderation List
router.get(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const filter: any = {};
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    const reviews = await ProductReview.find(filter).sort('-createdAt').limit(200).lean();
    sendResponse(res, { statusCode: 200, success: true, data: reviews });
  }),
);

router.put(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const updated = await ProductReview.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) throw new AppError(404, 'Review not found');
    await recomputeProductRating(updated.productSlug);
    void triggerClientRevalidation('products');
    sendResponse(res, { statusCode: 200, success: true, message: 'Review updated', data: updated });
  }),
);

router.delete(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const deleted = await ProductReview.findByIdAndDelete(req.params.id);
    if (deleted) await recomputeProductRating(deleted.productSlug);
    sendResponse(res, { statusCode: 200, success: true, message: 'Review deleted' });
  }),
);

export const reviewsRoutes = router;
