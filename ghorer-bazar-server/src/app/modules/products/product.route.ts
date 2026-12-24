import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import QueryBuilder from '../../builder/QueryBuilder.js';
import { Product } from './product.model.js';
import { Category } from '../categories/category.model.js';
import { Brand } from '../brands/brand.model.js';
import { StockLog } from '../reviews/review.model.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { triggerClientRevalidation } from '../../lib/revalidateClient.js';
import { logActivity } from '../settings/setting.model.js';

const router = Router();

// GET /api/v1/products
router.get(
  '/',
  catchAsync(async (req, res) => {
    const query: Record<string, any> = { ...req.query };
    const baseFilter: any = { isDeleted: false };

    if (!query.includeAll) {
      if (query.status && query.status !== 'all') {
        baseFilter.status = query.status;
      } else if (!query.admin) {
        baseFilter.status = 'active';
      }
    }

    if (query.category && query.category !== 'all') {
      const cat = String(query.category);
      if (cat === 'offer-zone' || cat === 'offered') {
        baseFilter.$or = [{ isOffer: true }, { discountBadge: { $ne: '' } }, { collections: 'offer-zone' }];
      } else if (cat === 'organic-certified' || cat === 'organic') {
        baseFilter.$or = [{ categorySlug: 'organic-certified' }, { collections: 'organic-certified' }];
      } else {
        // Match categorySlug OR subcategory parent OR collections
        const subCats = await Category.find({ parentSlug: cat, isDeleted: false }).select('slug');
        const slugs = [cat, ...subCats.map((c) => c.slug)];
        baseFilter.$or = [{ categorySlug: { $in: slugs } }, { collections: { $in: slugs } }];
      }
      delete query.category;
    }

    if (query.brand && query.brand !== 'all') {
      baseFilter.brandSlug = String(query.brand);
      delete query.brand;
    }

    if (query.collection && query.collection !== 'all') {
      baseFilter.collections = String(query.collection);
      delete query.collection;
    }

    if (query.featured === 'true') {
      baseFilter.isFeatured = true;
      delete query.featured;
    }
    if (query.topSelling === 'true') {
      baseFilter.isTopSelling = true;
      delete query.topSelling;
    }

    delete query.admin;
    delete query.includeAll;
    delete query.status;

    const qb = new QueryBuilder(Product.find(baseFilter), query)
      .search(['title', 'slug', 'sku', 'categoryName', 'brandName', 'shortDescription'])
      .filter()
      .sort()
      .paginate()
      .fields();

    const [products, meta] = await Promise.all([qb.modelQuery.lean(), qb.countTotal()]);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      meta,
      data: products,
    });
  }),
);

// GET /api/v1/products/live-search?q=...
router.get(
  '/live-search',
  catchAsync(async (req, res) => {
    const q = String(req.query.q || req.query.keyword || '').trim();
    if (q.length < 1) {
      return sendResponse(res, { statusCode: 200, success: true, data: { products: [], categories: [] } });
    }
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const [products, categories] = await Promise.all([
      Product.find({
        isDeleted: false,
        status: 'active',
        $or: [{ title: rx }, { categoryName: rx }, { slug: rx }, { sku: rx }],
      })
        .select('title slug price regularPrice discountBadge image stock categorySlug badges')
        .limit(8)
        .lean(),
      Category.find({ isDeleted: false, status: 'active', name: rx })
        .select('name slug image')
        .limit(4)
        .lean(),
    ]);
    sendResponse(res, { statusCode: 200, success: true, data: { products, categories } });
  }),
);

// GET /api/v1/products/slug/:slug
router.get(
  '/slug/:slug',
  catchAsync(async (req, res) => {
    const product = await Product.findOne({ slug: req.params.slug, isDeleted: false }).lean();
    if (!product) throw new AppError(404, 'Product not found');
    sendResponse(res, { statusCode: 200, success: true, data: product });
  }),
);

// GET /api/v1/products/slug/:slug/related
router.get(
  '/slug/:slug/related',
  catchAsync(async (req, res) => {
    const limit = Math.min(20, Number(req.query.limit) || 8);
    const current = await Product.findOne({ slug: req.params.slug, isDeleted: false }).lean();
    if (!current) return sendResponse(res, { statusCode: 200, success: true, data: [] });

    let related = await Product.find({
      isDeleted: false,
      status: 'active',
      slug: { $ne: current.slug },
      $or: [{ categorySlug: current.categorySlug }, { collections: { $in: current.collections || [] } }],
    })
      .sort('-salesCount -createdAt')
      .limit(limit)
      .lean();

    if (related.length < 4) {
      const more = await Product.find({
        isDeleted: false,
        status: 'active',
        slug: { $nin: [current.slug, ...related.map((r) => r.slug)] },
      })
        .sort('-isTopSelling -salesCount')
        .limit(limit - related.length)
        .lean();
      related = [...related, ...more];
    }

    sendResponse(res, { statusCode: 200, success: true, data: related });
  }),
);

// GET /api/v1/products/slug/:slug/stock (Dynamic live stock check - never cached)
router.get(
  '/slug/:slug/stock',
  catchAsync(async (req, res) => {
    const product = await Product.findOne({ slug: req.params.slug, isDeleted: false })
      .select('stock lowStockThreshold hasVariations variations price regularPrice')
      .lean();
    if (!product) throw new AppError(404, 'Product not found');
    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        inStock: product.stock > 0,
        stock: product.stock,
        lowStock: product.stock > 0 && product.stock <= (product.lowStockThreshold || 10),
        hasVariations: product.hasVariations,
        variations: product.variations,
      },
    });
  }),
);

// GET /api/v1/products/inventory/list (Admin Inventory Management)
router.get(
  '/inventory/list',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const { filter = 'all', search = '' } = req.query;
    const query: any = { isDeleted: false };
    if (filter === 'out_of_stock') query.stock = { $lte: 0 };
    else if (filter === 'low_stock') query.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };
    else if (filter === 'in_stock') query.stock = { $gt: 0 };

    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ title: rx }, { sku: rx }, { categoryName: rx }];
    }

    const [items, totalCount, lowCount, outCount, recentLogs] = await Promise.all([
      Product.find(query).sort('stock title').limit(200).lean(),
      Product.countDocuments({ isDeleted: false }),
      Product.countDocuments({ isDeleted: false, stock: { $gt: 0, $lte: 10 } }),
      Product.countDocuments({ isDeleted: false, stock: { $lte: 0 } }),
      StockLog.find().sort('-createdAt').limit(30).lean(),
    ]);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        summary: { total: totalCount, lowStock: lowCount, outOfStock: outCount, inStock: totalCount - outCount },
        items,
        recentLogs,
      },
    });
  }),
);

// PATCH /api/v1/products/inventory/:id/adjust
router.patch(
  '/inventory/:id/adjust',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const { stock, note } = req.body;
    const newStock = Math.max(0, Number(stock));
    if (Number.isNaN(newStock)) throw new AppError(400, 'Valid stock quantity required');

    const product = await Product.findById(req.params.id);
    if (!product || product.isDeleted) throw new AppError(404, 'Product not found');

    const previousStock = product.stock;
    product.stock = newStock;
    await product.save();

    await StockLog.create({
      productId: product._id,
      productTitle: product.title,
      previousStock,
      change: newStock - previousStock,
      newStock,
      reason: newStock > previousStock ? 'RESTOCK' : 'MANUAL_ADJUST',
      updatedBy: req.user!.name || req.user!.email,
      note: note || 'Adjusted from Inventory page',
    });

    await logActivity({
      channel: 'inventory',
      action: 'inventory.adjust',
      details: `${product.title}: stock ${previousStock} → ${newStock}`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    void triggerClientRevalidation('products');

    sendResponse(res, { statusCode: 200, success: true, message: 'Stock updated', data: product });
  }),
);

// GET /api/v1/products/:id
router.get(
  '/:id',
  catchAsync(async (req, res) => {
    const product = await Product.findOne({ _id: req.params.id, isDeleted: false }).lean();
    if (!product) throw new AppError(404, 'Product not found');
    sendResponse(res, { statusCode: 200, success: true, data: product });
  }),
);

// POST /api/v1/products (Admin Create)
router.post(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const payload = { ...req.body };
    if (!payload.title) throw new AppError(400, 'Product title is required');
    if (!payload.slug) {
      payload.slug = String(payload.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    const regularPrice = Number(payload.regularPrice ?? payload.price ?? 0);
    const salePrice = payload.salePrice !== undefined && payload.salePrice !== '' && payload.salePrice !== null ? Number(payload.salePrice) : null;
    payload.regularPrice = regularPrice;
    payload.salePrice = salePrice;
    payload.price = salePrice && salePrice > 0 && salePrice < regularPrice ? salePrice : regularPrice;
    if (salePrice && salePrice < regularPrice && !payload.discountBadge) {
      const pct = Math.round(((regularPrice - salePrice) / regularPrice) * 100);
      if (pct > 0) payload.discountBadge = `Save ${pct}%`;
    }
    if (!payload.image) {
      payload.image = payload.images?.[0] || '/media/company_logo_qJaKf1768887846.png';
    }
    if (payload.categorySlug) {
      const cat = await Category.findOne({ slug: payload.categorySlug });
      if (cat) {
        payload.categoryId = cat._id;
        payload.categoryName = cat.name;
      }
    }
    if (payload.brandSlug) {
      const br = await Brand.findOne({ slug: payload.brandSlug });
      if (br) {
        payload.brandId = br._id;
        payload.brandName = br.name;
      }
    }

    const created = await Product.create(payload);

    await logActivity({
      channel: 'products',
      action: 'product.create',
      details: `Created product "${created.title}" (৳${created.price})`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });
    void triggerClientRevalidation('products');

    sendResponse(res, { statusCode: 201, success: true, message: 'Product created successfully', data: created });
  }),
);

// PUT /api/v1/products/:id (Admin Update)
router.put(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const payload = { ...req.body };
    if (payload.regularPrice !== undefined || payload.salePrice !== undefined) {
      const reg = Number(payload.regularPrice ?? payload.price ?? 0);
      const sale = payload.salePrice !== undefined && payload.salePrice !== '' && payload.salePrice !== null ? Number(payload.salePrice) : null;
      payload.regularPrice = reg;
      payload.salePrice = sale;
      payload.price = sale && sale > 0 && sale < reg ? sale : reg;
      if (sale && sale < reg) {
        const pct = Math.round(((reg - sale) / reg) * 100);
        if (pct > 0) payload.discountBadge = `Save ${pct}%`;
      } else {
        payload.discountBadge = payload.discountBadge || '';
      }
    }
    if (payload.categorySlug) {
      const cat = await Category.findOne({ slug: payload.categorySlug });
      if (cat) {
        payload.categoryId = cat._id;
        payload.categoryName = cat.name;
      }
    }
    if (payload.brandSlug) {
      const br = await Brand.findOne({ slug: payload.brandSlug });
      if (br) {
        payload.brandId = br._id;
        payload.brandName = br.name;
      }
    }

    const updated = await Product.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      payload,
      { new: true, runValidators: true },
    );
    if (!updated) throw new AppError(404, 'Product not found');

    await logActivity({
      channel: 'products',
      action: 'product.update',
      details: `Updated product "${updated.title}"`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });
    void triggerClientRevalidation('products');

    sendResponse(res, { statusCode: 200, success: true, message: 'Product updated successfully', data: updated });
  }),
);

// DELETE /api/v1/products/:id
router.delete(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const deleted = await Product.findByIdAndUpdate(req.params.id, { isDeleted: true }, { new: true });
    if (!deleted) throw new AppError(404, 'Product not found');
    await logActivity({
      channel: 'products',
      action: 'product.delete',
      details: `Deleted product "${deleted.title}"`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });
    void triggerClientRevalidation('products');
    sendResponse(res, { statusCode: 200, success: true, message: 'Product deleted' });
  }),
);

export const productsRoutes = router;
