import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import { Category } from './category.model.js';
import { Brand } from '../brands/brand.model.js';
import { Product } from '../products/product.model.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { triggerClientRevalidation } from '../../lib/revalidateClient.js';
import { logActivity } from '../settings/setting.model.js';

const router = Router();

// ─── CATEGORIES ─────────────────────────────────────────────────────────────

router.get(
  '/',
  catchAsync(async (req, res) => {
    const filter: any = { isDeleted: false };
    if (req.query.homeVisible === 'true') filter.homeVisible = true;
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;

    const [categories, counts] = await Promise.all([
      Category.find(filter).sort('sortOrder homeSortOrder name').lean(),
      Product.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$categorySlug', count: { $sum: 1 } } },
      ]),
    ]);
    const countMap = new Map(counts.map((c: any) => [c._id, c.count]));
    const data = categories.map((c) => ({
      ...c,
      productCount: countMap.get(c.slug) || 0,
    }));

    sendResponse(res, { statusCode: 200, success: true, data });
  }),
);

router.post(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const payload = { ...req.body };
    if (!payload.name) throw new AppError(400, 'Category name is required');
    if (!payload.slug) {
      payload.slug = String(payload.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }
    const created = await Category.create(payload);
    await logActivity({
      channel: 'products',
      action: 'category.create',
      details: `Created category "${created.name}"`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });
    void triggerClientRevalidation('categories');
    sendResponse(res, { statusCode: 201, success: true, message: 'Category created', data: created });
  }),
);

router.put(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const updated = await Category.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      req.body,
      { new: true },
    );
    if (!updated) throw new AppError(404, 'Category not found');
    void triggerClientRevalidation('categories');
    sendResponse(res, { statusCode: 200, success: true, message: 'Category updated', data: updated });
  }),
);

router.delete(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const cat = await Category.findByIdAndUpdate(req.params.id, { isDeleted: true }, { new: true });
    if (!cat) throw new AppError(404, 'Category not found');
    if (req.query.reassignNull === 'true') {
      await Product.updateMany({ categorySlug: cat.slug }, { categorySlug: 'uncategorized', categoryName: 'Uncategorized' });
    }
    void triggerClientRevalidation('categories');
    sendResponse(res, { statusCode: 200, success: true, message: 'Category deleted' });
  }),
);

export const categoriesRoutes = router;

// ─── BRANDS ─────────────────────────────────────────────────────────────────

const brandRouter = Router();

brandRouter.get(
  '/',
  catchAsync(async (req, res) => {
    const filter: any = { isDeleted: false };
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    const [brands, counts] = await Promise.all([
      Brand.find(filter).sort('sortOrder name').lean(),
      Product.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$brandSlug', count: { $sum: 1 } } },
      ]),
    ]);
    const countMap = new Map(counts.map((c: any) => [c._id, c.count]));
    const data = brands.map((b) => ({ ...b, productCount: countMap.get(b.slug) || 0 }));
    sendResponse(res, { statusCode: 200, success: true, data });
  }),
);

brandRouter.post(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const payload = { ...req.body };
    if (!payload.name) throw new AppError(400, 'Brand name is required');
    if (!payload.slug) {
      payload.slug = String(payload.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }
    const created = await Brand.create(payload);
    void triggerClientRevalidation('brands');
    sendResponse(res, { statusCode: 201, success: true, message: 'Brand created', data: created });
  }),
);

brandRouter.put(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const updated = await Brand.findOneAndUpdate({ _id: req.params.id, isDeleted: false }, req.body, { new: true });
    if (!updated) throw new AppError(404, 'Brand not found');
    void triggerClientRevalidation('brands');
    sendResponse(res, { statusCode: 200, success: true, message: 'Brand updated', data: updated });
  }),
);

brandRouter.delete(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    await Brand.findByIdAndUpdate(req.params.id, { isDeleted: true });
    void triggerClientRevalidation('brands');
    sendResponse(res, { statusCode: 200, success: true, message: 'Brand deleted' });
  }),
);

export const brandsRoutes = brandRouter;
