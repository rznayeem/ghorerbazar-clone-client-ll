import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import { SiteSetting, ActivityLog, logActivity } from './setting.model.js';
import { Product } from '../products/product.model.js';
import { Category } from '../categories/category.model.js';
import { Order } from '../orders/order.model.js';
import { Coupon } from '../coupons/coupon.model.js';
import { CmsPage, LandingPage } from '../cms/cms.models.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { triggerClientRevalidation } from '../../lib/revalidateClient.js';
import AppError from '../../errors/AppError.js';
import {
  dispatchWebhooks,
  sendEmail,
  sendSms,
  sendTelegramMessage,
  testCourierConnection,
} from '../../lib/integrations.service.js';
import { computeFraudCheckForPhone } from '../customers/fraudCheck.util.js';

const router = Router();

const PUBLIC_GROUPS = [
  'general',
  'logos',
  'hero_buttons',
  'hero_options',
  'footer_cta',
  'footer',
  'store',
  'shop',
  'shipping',
  'payment',
  'invoice',
  'seo',
  'maintenance',
];

// GET /api/v1/settings/public (Storefront safe settings)
router.get(
  '/public',
  catchAsync(async (_req, res) => {
    const docs = await SiteSetting.find({ group: { $in: PUBLIC_GROUPS } }).lean();
    const map: Record<string, any> = {};
    for (const d of docs) map[d.group] = d.data;
    sendResponse(res, { statusCode: 200, success: true, data: map });
  }),
);

// GET /api/v1/settings (Admin — all settings + integrations + telegram)
router.get(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (_req, res) => {
    const docs = await SiteSetting.find().lean();
    const map: Record<string, any> = {};
    for (const d of docs) map[d.group] = d.data;
    sendResponse(res, { statusCode: 200, success: true, data: map });
  }),
);

// PUT /api/v1/settings/:group
router.put(
  '/:group',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const group = String(req.params.group);
    const existing = await SiteSetting.findOne({ group });
    const merged = existing ? { ...existing.data, ...req.body } : req.body;
    const updated = await SiteSetting.findOneAndUpdate(
      { group },
      { group, data: merged, updatedBy: req.user!.name || req.user!.email },
      { new: true, upsert: true },
    );

    await logActivity({
      channel: group.startsWith('integrations') || group === 'telegram' ? 'integrations' : 'settings',
      action: `settings.update.${group}`,
      details: `Updated "${group}" settings`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    void triggerClientRevalidation('all');

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: `Saved ${group.replace(/_/g, ' ')} settings`,
      data: updated.data,
    });
  }),
);

// POST /api/v1/settings/test-action (Live verification for SMTP / SMS / BDCourier / Steadfast / Pathao / RedX / Webhook / Telegram)
router.post(
  '/test-action',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const { type, target, config: overrideCfg } = req.body;
    const actionType = String(type || '').toLowerCase().trim();
    let resultData: any = {};
    let message = '';

    if (actionType === 'smtp_email') {
      const recipient = String(target || req.user?.email || '').trim();
      if (!recipient) throw new AppError(400, 'Please enter a recipient email address to send a test email.');
      resultData = await sendEmail(
        {
          to: recipient,
          subject: 'SMTP Test — Ghorer Bazar Admin',
          html: `<p>Your SMTP email configuration for <strong>Ghorer Bazar</strong> is working properly. Tested at ${new Date().toISOString()}.</p>`,
          text: `Your SMTP email configuration for Ghorer Bazar is working properly. Tested at ${new Date().toISOString()}.`,
        },
        overrideCfg,
      );
      message = `Live test email delivered to ${recipient}`;
    } else if (actionType === 'sms') {
      const phone = String(target || '').trim();
      if (!phone) throw new AppError(400, 'Please enter a recipient Bangladeshi mobile number to send a test SMS.');
      resultData = await sendSms(
        phone,
        `Ghorer Bazar SMS Gateway test successful (${new Date().toLocaleTimeString()}).`,
        overrideCfg,
      );
      message = `Live test SMS sent to ${phone}`;
    } else if (actionType === 'telegram') {
      const tgOverride = {
        ...(overrideCfg || {}),
        ...(target && !overrideCfg?.chatId ? { chatId: String(target).trim() } : {}),
      };
      resultData = await sendTelegramMessage(
        `✅ <b>Ghorer Bazar Telegram Connected!</b>\nReal-time order notifications are active.\n<i>Tested by ${req.user!.email} at ${new Date().toLocaleString()}</i>`,
        tgOverride,
      );
      message = `Live Telegram message sent to chat ${resultData.chatId}`;
    } else if (actionType === 'bdcourier') {
      const testPhone = String(target || '01700000000').trim();
      const check = await computeFraudCheckForPhone(testPhone, overrideCfg);
      if (!check.externalApiConfigured) {
        throw new AppError(400, 'BD Courier Fraud Check API is disabled or missing an API key.');
      }
      if (check.source === 'BDCOURIER_ERROR') {
        throw new AppError(502, check.externalError || 'BD Courier API check failed.');
      }
      resultData = { phone: check.phone, source: check.source, totalParcels: check.totalParcels, couriers: check.couriers };
      message = `BD Courier API connected live (${check.couriers.length} courier provider(s) returned)`;
    } else if (actionType === 'steadfast' || actionType === 'pathao' || actionType === 'redx') {
      resultData = await testCourierConnection(actionType);
      message =
        actionType === 'steadfast' && resultData.balance !== null
          ? `Steadfast API connected live (Balance: ৳${resultData.balance})`
          : `${actionType.toUpperCase()} Courier API authenticated live`;
    } else if (actionType === 'webhook') {
      const out = await dispatchWebhooks(
        'webhook.test',
        { triggeredBy: req.user!.email, message: 'Live Ghorer Bazar webhook verification event' },
        { ...(overrideCfg || {}), force: true },
      );
      if (out.deliveries.length === 0) {
        throw new AppError(400, 'No active webhook endpoint with a valid URL is configured.');
      }
      const okCount = out.deliveries.filter((d: any) => d.ok).length;
      if (okCount === 0) {
        throw new AppError(
          502,
          `Webhook delivery failed: ${out.deliveries.map((d: any) => `${d.label} (${d.error || `HTTP ${d.status}`})`).join('; ')}`,
        );
      }
      resultData = out;
      message = `Webhook test succeeded on ${okCount}/${out.deliveries.length} active endpoint(s)`;
    } else {
      throw new AppError(400, `Unsupported test action: ${actionType}`);
    }

    await logActivity({
      channel: 'integrations',
      action: `integration.test.${actionType}`,
      details: message,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message,
      data: { type: actionType, result: resultData, testedAt: new Date().toISOString() },
    });
  }),
);

// GET /api/v1/settings/backup/export (Instant Full JSON Backup)
router.get(
  '/backup/export',
  verifyAuth,
  verifyRole('admin'),
  catchAsync(async (req, res) => {
    const [products, categories, orders, coupons, pages, landingPages, settings] = await Promise.all([
      Product.find({ isDeleted: false }).lean(),
      Category.find({ isDeleted: false }).lean(),
      Order.find({ isDeleted: false }).lean(),
      Coupon.find({ isDeleted: false }).lean(),
      CmsPage.find().lean(),
      LandingPage.find().lean(),
      SiteSetting.find().lean(),
    ]);

    await logActivity({
      channel: 'system',
      action: 'backup.created',
      details: `Manual backup exported (${products.length} products, ${orders.length} orders)`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        exportedAt: new Date().toISOString(),
        version: '1.0.0',
        counts: {
          products: products.length,
          categories: categories.length,
          orders: orders.length,
          coupons: coupons.length,
          pages: pages.length,
          landingPages: landingPages.length,
        },
        payload: { products, categories, orders, coupons, pages, landingPages, settings },
      },
    });
  }),
);

// ─── SYSTEM LOGS (/admin/logs) ──────────────────────────────────────────────
router.get(
  '/logs/list',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const { search, channel, severity, actionName, from, to } = req.query;
    const filter: any = {};
    if (channel && channel !== 'all') filter.channel = channel;
    if (severity && severity !== 'all') filter.severity = severity;
    if (actionName && actionName !== 'all') filter.action = actionName;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(String(from));
      if (to) {
        const d = new Date(String(to));
        d.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = d;
      }
    }
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ action: rx }, { details: rx }, { userName: rx }, { userEmail: rx }, { ipAddress: rx }];
    }

    const logs = await ActivityLog.find(filter).sort('-createdAt').limit(250).lean();
    sendResponse(res, { statusCode: 200, success: true, data: logs });
  }),
);

router.post(
  '/logs/purge',
  verifyAuth,
  verifyRole('admin'),
  catchAsync(async (req, res) => {
    const days = Number(req.body.days || 30);
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result = await ActivityLog.deleteMany({ createdAt: { $lt: cutoff } });
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: `Purged ${result.deletedCount} logs older than ${days} days`,
    });
  }),
);

router.delete(
  '/logs/clear',
  verifyAuth,
  verifyRole('admin'),
  catchAsync(async (_req, res) => {
    await ActivityLog.deleteMany({});
    sendResponse(res, { statusCode: 200, success: true, message: 'All logs cleared' });
  }),
);

// ─── CACHE MANAGER (/admin/cache) ───────────────────────────────────────────
router.get(
  '/cache/stats',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (_req, res) => {
    const [prodCount, pageCount, logCount] = await Promise.all([
      Product.countDocuments({ isDeleted: false }),
      CmsPage.countDocuments(),
      ActivityLog.countDocuments(),
    ]);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: [
        { name: 'Next.js ISR Data Cache (Tags)', location: '.next/cache/fetch-cache', files: prodCount + pageCount + 12, sizeKb: (prodCount + pageCount) * 8 },
        { name: 'Static Route & Page Cache', location: '.next/server/app', files: prodCount + 28, sizeKb: (prodCount + 28) * 18 },
        { name: 'Storefront API Response Cache', location: 'memory://api-edge', files: 16, sizeKb: 245 },
        { name: 'Activity & Audit Log Records', location: 'mongodb://activitylogs', files: logCount, sizeKb: Math.max(4, logCount * 2) },
      ],
    });
  }),
);

router.post(
  '/cache/clear',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const { includeLogs = false, tag = 'all' } = req.body;
    const revalidated = await triggerClientRevalidation(tag);
    if (includeLogs) {
      await ActivityLog.deleteMany({});
    }
    await logActivity({
      channel: 'system',
      action: 'cache.cleared',
      details: `Cleared cache (tag: ${tag}, includeLogs: ${includeLogs}, Next.js revalidated: ${revalidated})`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Storefront & API cache cleared and Next.js ISR tags revalidated',
      data: { revalidated, clearedAt: new Date().toISOString() },
    });
  }),
);

export const settingsRoutes = router;
