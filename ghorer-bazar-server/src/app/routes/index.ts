import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.route.js';
import { usersRoutes } from '../modules/users/user.route.js';
import { productsRoutes } from '../modules/products/product.route.js';
import { categoriesRoutes, brandsRoutes } from '../modules/categories/category.route.js';
import { combosRoutes } from '../modules/combos/combo.route.js';
import { ordersRoutes } from '../modules/orders/order.route.js';
import { incompleteCheckoutRoutes } from '../modules/incomplete-checkouts/incompleteCheckout.route.js';
import { couponRoutes } from '../modules/coupons/coupon.route.js';
import { customersRoutes } from '../modules/customers/customer.route.js';
import { reviewsRoutes } from '../modules/reviews/review.route.js';
import { analyticsRoutes } from '../modules/analytics/analytics.route.js';
import { cmsRoutes } from '../modules/cms/cms.route.js';
import { settingsRoutes } from '../modules/settings/setting.route.js';
import { ContactMessage } from '../modules/contact/contact.model.js';
import { SiteSetting, logActivity } from '../modules/settings/setting.model.js';
import { sendTelegramMessage } from '../lib/integrations.service.js';
import catchAsync from '../utils/catchAsync.js';
import AppError from '../errors/AppError.js';
import { upload } from '../middlewares/upload.js';
import { verifyAuth, verifyRole } from '../middlewares/verifyAuth.js';
import sendResponse from '../utils/sendResponse.js';

const router = Router();

const moduleRoutes = [
  { path: '/auth', route: authRoutes },
  { path: '/users', route: usersRoutes },
  { path: '/products', route: productsRoutes },
  { path: '/categories', route: categoriesRoutes },
  { path: '/brands', route: brandsRoutes },
  { path: '/combos', route: combosRoutes },
  { path: '/orders', route: ordersRoutes },
  { path: '/incomplete-checkouts', route: incompleteCheckoutRoutes },
  { path: '/coupons', route: couponRoutes },
  { path: '/customers', route: customersRoutes },
  { path: '/reviews', route: reviewsRoutes },
  { path: '/analytics', route: analyticsRoutes },
  { path: '/cms', route: cmsRoutes },
  { path: '/settings', route: settingsRoutes },
];

moduleRoutes.forEach((r) => router.use(r.path, r.route));

// Media Upload endpoint for Admin Forms
router.post(
  '/upload',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  upload.array('files', 10),
  (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    const urls = files.map((f) => `/uploads/${f.filename}`);
    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: `${urls.length} file(s) uploaded`,
      data: { urls, url: urls[0] || '' },
    });
  },
);

// Public Contact Form endpoint (/page/contact-us) — persisted in MongoDB + optional Telegram alert
router.post(
  '/contact',
  catchAsync(async (req, res) => {
    const { name, phone, email, subject, message } = req.body;
    if (!name || !phone || !message) {
      throw new AppError(400, 'Name, phone number, and message are required');
    }
    const created = await ContactMessage.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim().toLowerCase() : '',
      subject: subject ? String(subject).trim() : 'Website Contact Form',
      message: String(message).trim(),
      ipAddress: req.ip,
    });

    await logActivity({
      channel: 'customers',
      action: 'contact.submitted',
      details: `Contact inquiry from ${created.name} (${created.phone})`,
      ipAddress: req.ip,
    });

    // Notify admin via Telegram if enabled (non-blocking)
    void (async () => {
      try {
        const tg = await SiteSetting.findOne({ group: 'telegram' }).lean();
        if (tg?.data?.enabled && tg.data.botToken && tg.data.chatId) {
          await sendTelegramMessage(
            `📩 <b>New Contact Message</b>\n👤 ${created.name} (<code>${created.phone}</code>)\n${created.email ? `✉️ ${created.email}\n` : ''}💬 ${created.message}`,
            tg.data,
          );
        }
      } catch {
        // Non-blocking
      }
    })();

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: 'Thank you for contacting Ghorer Bazar! Our support team will get back to you shortly.',
      data: { id: created._id, receivedAt: created.createdAt },
    });
  }),
);

// Admin Contact Messages Inbox
router.get(
  '/contact',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const status = String(req.query.status || 'all');
    const filter: any = {};
    if (status !== 'all') filter.status = status;
    const messages = await ContactMessage.find(filter).sort('-createdAt').limit(200).lean();
    sendResponse(res, { statusCode: 200, success: true, data: messages });
  }),
);

router.patch(
  '/contact/:id',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, adminNote: req.body.adminNote },
      { new: true },
    );
    if (!updated) throw new AppError(404, 'Message not found');
    sendResponse(res, { statusCode: 200, success: true, message: 'Inquiry updated', data: updated });
  }),
);

router.delete(
  '/contact/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    await ContactMessage.findByIdAndDelete(req.params.id);
    sendResponse(res, { statusCode: 200, success: true, message: 'Inquiry deleted' });
  }),
);

export default router;
