import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import {
  HomepageSection,
  HeroSlide,
  HeroBadge,
  Testimonial,
  MenuItem,
  PopupAd,
  Faq,
  FeatureItem,
  CmsPage,
  LandingPage,
} from './cms.models.js';
import { Product } from '../products/product.model.js';
import { Category } from '../categories/category.model.js';
import { Brand } from '../brands/brand.model.js';
import { Combo } from '../combos/combo.model.js';
import { SiteSetting, logActivity } from '../settings/setting.model.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { triggerClientRevalidation } from '../../lib/revalidateClient.js';

const router = Router();

// ─── STOREFRONT UNIFIED HOME AGGREGATE (ULTRA-FAST SSR/ISR) ────────────────
router.get(
  '/storefront-home',
  catchAsync(async (_req, res) => {
    const [
      sections,
      heroSlides,
      heroBadges,
      categories,
      brands,
      topSelling,
      combos,
      testimonials,
      features,
      popups,
      allProducts,
      menus,
      settingsDocs,
    ] = await Promise.all([
      HomepageSection.find({ isActive: true }).sort('sortOrder').lean(),
      HeroSlide.find({ isActive: true }).sort('sortOrder').lean(),
      HeroBadge.find({ isActive: true }).sort('sortOrder').lean(),
      Category.find({ isDeleted: false, status: 'active', homeVisible: true }).sort('homeSortOrder sortOrder').lean(),
      Brand.find({ isDeleted: false, status: 'active' }).sort('sortOrder').lean(),
      Product.find({ isDeleted: false, status: 'active', isTopSelling: true }).sort('sortOrder').limit(8).lean(),
      Combo.find({ isDeleted: false, status: 'active' }).sort('sortOrder').lean(),
      Testimonial.find({ isActive: true }).sort('sortOrder').lean(),
      FeatureItem.find({ isActive: true }).sort('sortOrder').lean(),
      PopupAd.find({ isActive: true }).sort('sortOrder').lean(),
      Product.find({ isDeleted: false, status: 'active' }).sort('sortOrder -createdAt').lean(),
      MenuItem.find({ isActive: true }).sort('sortOrder').lean(),
      SiteSetting.find({
        group: { $in: ['general', 'logos', 'hero_buttons', 'hero_options', 'footer_cta', 'footer', 'store', 'shop', 'shipping', 'payment', 'seo', 'maintenance'] },
      }).lean(),
    ]);

    const settings: Record<string, any> = {};
    for (const s of settingsDocs) settings[s.group] = s.data;

    // Resolve products for each product_slider / just_for_you section
    const resolvedSections = sections.map((sec) => {
      if (sec.type === 'product_slider' || sec.type === 'just_for_you') {
        const slug = sec.collectionSlug || sec.key;
        let matched = allProducts.filter(
          (p) => p.collections?.includes(slug) || p.categorySlug === slug,
        );
        if (matched.length === 0) matched = allProducts.slice(0, 10);
        return { ...sec, products: matched.slice(0, 12) };
      }
      return sec;
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        sections: resolvedSections,
        heroSlides,
        heroBadges,
        categories,
        brands,
        topSelling: topSelling.length ? topSelling : allProducts.slice(0, 4),
        combos,
        testimonials,
        features,
        popups,
        cartUpsells: allProducts.slice(0, 10),
        menus: {
          header: menus.filter((m) => m.location === 'header'),
          catnav: menus.filter((m) => m.location === 'catnav'),
          mobile: menus.filter((m) => m.location === 'mobile'),
        },
        settings,
      },
    });
  }),
);

// Helper factory for simple ordered CMS collections
function mountSimpleCrud(basePath: string, Model: any, tag: string, label: string) {
  router.get(
    basePath,
    catchAsync(async (req, res) => {
      const filter: any = {};
      if (req.query.active === 'true') filter.isActive = true;
      if (req.query.location) filter.location = req.query.location;
      if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
      const items = await Model.find(filter).sort('sortOrder createdAt').lean();
      sendResponse(res, { statusCode: 200, success: true, data: items });
    }),
  );

  router.post(
    basePath,
    verifyAuth,
    verifyRole('admin', 'manager'),
    catchAsync(async (req, res) => {
      const created = await Model.create(req.body);
      await logActivity({
        channel: 'cms',
        action: `${label}.create`,
        details: `Created ${label}: ${created.title || created.label || created.name || created.question || created._id}`,
        userId: req.user!.id,
        userName: req.user!.name,
        userEmail: req.user!.email,
        ipAddress: req.ip,
      });
      void triggerClientRevalidation(tag);
      sendResponse(res, { statusCode: 201, success: true, message: `${label} created`, data: created });
    }),
  );

  router.post(
    `${basePath}/reorder`,
    verifyAuth,
    verifyRole('admin', 'manager'),
    catchAsync(async (req, res) => {
      const { orderedIds } = req.body;
      if (Array.isArray(orderedIds)) {
        await Promise.all(
          orderedIds.map((id: string, idx: number) =>
            Model.findByIdAndUpdate(id, { sortOrder: idx + 1 }),
          ),
        );
      }
      void triggerClientRevalidation(tag);
      sendResponse(res, { statusCode: 200, success: true, message: 'Order saved' });
    }),
  );

  router.put(
    `${basePath}/:id`,
    verifyAuth,
    verifyRole('admin', 'manager'),
    catchAsync(async (req, res) => {
      const updated = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true });
      if (!updated) throw new AppError(404, `${label} not found`);
      void triggerClientRevalidation(tag);
      sendResponse(res, { statusCode: 200, success: true, message: `${label} updated`, data: updated });
    }),
  );

  router.delete(
    `${basePath}/:id`,
    verifyAuth,
    verifyRole('admin', 'manager'),
    catchAsync(async (req, res) => {
      await Model.findByIdAndDelete(req.params.id);
      void triggerClientRevalidation(tag);
      sendResponse(res, { statusCode: 200, success: true, message: `${label} deleted` });
    }),
  );
}

mountSimpleCrud('/homepage', HomepageSection, 'homepage', 'Homepage section');
mountSimpleCrud('/hero-slides', HeroSlide, 'homepage', 'Hero slide');
mountSimpleCrud('/hero-badges', HeroBadge, 'homepage', 'Hero badge');
mountSimpleCrud('/testimonials', Testimonial, 'homepage', 'Review slide');
mountSimpleCrud('/menus', MenuItem, 'menus', 'Menu item');
mountSimpleCrud('/popup-ads', PopupAd, 'popups', 'Popup ad');
mountSimpleCrud('/faqs', Faq, 'faqs', 'FAQ');
mountSimpleCrud('/features', FeatureItem, 'homepage', 'Feature');
mountSimpleCrud('/pages', CmsPage, 'pages', 'CMS page');

// GET /api/v1/cms/pages/slug/:slug
router.get(
  '/pages/slug/:slug',
  catchAsync(async (req, res) => {
    const page = await CmsPage.findOne({ slug: req.params.slug }).lean();
    if (!page) throw new AppError(404, 'Page not found');
    sendResponse(res, { statusCode: 200, success: true, data: page });
  }),
);

// ─── LANDING PAGE BUILDER (/admin/landing-pages & /lp/[slug]) ───────────────
router.get(
  '/landing-pages',
  catchAsync(async (req, res) => {
    const filter: any = {};
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    if (req.query.q) {
      const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { slug: rx }];
    }
    const pages = await LandingPage.find(filter).populate('productId', 'title slug price regularPrice image stock').sort('-updatedAt').lean();
    sendResponse(res, { statusCode: 200, success: true, data: pages });
  }),
);

router.get(
  '/landing-pages/slug/:slug',
  catchAsync(async (req, res) => {
    const page = await LandingPage.findOne({ slug: req.params.slug }).populate('productId').lean();
    if (!page) throw new AppError(404, 'Landing page not found');
    sendResponse(res, { statusCode: 200, success: true, data: page });
  }),
);

router.get(
  '/landing-pages/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const page = await LandingPage.findById(req.params.id).lean();
    if (!page) throw new AppError(404, 'Landing page not found');
    sendResponse(res, { statusCode: 200, success: true, data: page });
  }),
);

router.post(
  '/landing-pages',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const payload = { ...req.body };
    if (!payload.slug && payload.title) {
      payload.slug = String(payload.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '-' + Date.now().toString().slice(-4);
    }
    const created = await LandingPage.create(payload);
    void triggerClientRevalidation('landing-pages');
    sendResponse(res, { statusCode: 201, success: true, message: 'Landing page created', data: created });
  }),
);

router.put(
  '/landing-pages/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const updated = await LandingPage.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) throw new AppError(404, 'Landing page not found');
    void triggerClientRevalidation('landing-pages');
    sendResponse(res, { statusCode: 200, success: true, message: 'Landing page saved', data: updated });
  }),
);

router.post(
  '/landing-pages/:id/duplicate',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const orig = await LandingPage.findById(req.params.id).lean();
    if (!orig) throw new AppError(404, 'Landing page not found');
    const copyData: any = { ...orig };
    delete copyData._id;
    delete copyData.createdAt;
    delete copyData.updatedAt;
    copyData.title = `${orig.title} (Copy)`;
    copyData.slug = `${orig.slug}-copy-${Date.now().toString().slice(-4)}`;
    copyData.status = 'draft';
    const created = await LandingPage.create(copyData);
    sendResponse(res, { statusCode: 201, success: true, message: 'Landing page duplicated', data: created });
  }),
);

router.delete(
  '/landing-pages/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    await LandingPage.findByIdAndDelete(req.params.id);
    void triggerClientRevalidation('landing-pages');
    sendResponse(res, { statusCode: 200, success: true, message: 'Landing page deleted' });
  }),
);

export const cmsRoutes = router;
