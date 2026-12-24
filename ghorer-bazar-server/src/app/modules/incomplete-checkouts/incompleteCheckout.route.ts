import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import { IncompleteCheckout } from './incompleteCheckout.model.js';
import { Order } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';
import { StockLog } from '../reviews/review.model.js';
import { SiteSetting } from '../settings/setting.model.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { computeFraudCheckForPhone, normalizeBdPhone } from '../customers/fraudCheck.util.js';
import { notifyOrderCreated } from '../../lib/integrations.service.js';

const router = Router();

// POST /api/v1/incomplete-checkouts/capture (Public debounced checkout capture)
router.post(
  '/capture',
  catchAsync(async (req, res) => {
    const { sessionKey, customer, items = [], subtotal = 0, deliveryCharge = 0, total = 0, source = 'Checkout' } = req.body;
    if (!sessionKey) throw new AppError(400, 'sessionKey required');
    if (!customer?.phone && !customer?.name && items.length === 0) {
      return sendResponse(res, { statusCode: 200, success: true, data: null });
    }

    let doc = await IncompleteCheckout.findOne({ sessionKey, status: { $ne: 'converted' } });
    if (doc) {
      doc.customer = { ...doc.customer, ...customer };
      if (items.length > 0) doc.items = items;
      doc.subtotal = subtotal;
      doc.deliveryCharge = deliveryCharge;
      doc.total = total;
      doc.source = source;
      doc.lastActivityAt = new Date();
      await doc.save();
    } else {
      doc = await IncompleteCheckout.create({
        checkoutId: `INC-${Date.now().toString().slice(-6)}`,
        sessionKey,
        customer: customer || {},
        items,
        subtotal,
        deliveryCharge,
        total,
        source,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        lastActivityAt: new Date(),
      });
    }
    sendResponse(res, { statusCode: 200, success: true, data: doc });
  }),
);

// GET /api/v1/incomplete-checkouts (Admin)
router.get(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const { search, status, dateFrom, dateTo } = req.query;
    const filter: any = {};
    if (status && status !== 'all') filter.status = status;
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(String(dateFrom));
      if (dateTo) {
        const d = new Date(String(dateTo));
        d.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = d;
      }
    }
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ checkoutId: rx }, { 'customer.name': rx }, { 'customer.phone': rx }];
    }
    const list = await IncompleteCheckout.find(filter).sort('-lastActivityAt').limit(200).lean();
    sendResponse(res, { statusCode: 200, success: true, data: list });
  }),
);

// GET /api/v1/incomplete-checkouts/:id
router.get(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const doc = await IncompleteCheckout.findById(req.params.id).lean();
    if (!doc) throw new AppError(404, 'Incomplete checkout not found');
    sendResponse(res, { statusCode: 200, success: true, data: doc });
  }),
);

// PATCH /api/v1/incomplete-checkouts/:id (Reopen / Contacted / Note)
router.patch(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const updated = await IncompleteCheckout.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) throw new AppError(404, 'Incomplete checkout not found');
    sendResponse(res, { statusCode: 200, success: true, message: 'Updated', data: updated });
  }),
);

// POST /api/v1/incomplete-checkouts/:id/convert (Convert abandoned checkout into real Order)
router.post(
  '/:id/convert',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const inc = await IncompleteCheckout.findById(req.params.id);
    if (!inc) throw new AppError(404, 'Incomplete checkout not found');

    const invSetting = await SiteSetting.findOneAndUpdate(
      { group: 'invoice' },
      { $inc: { 'data.sequenceCounter': 1 } },
      { new: true },
    ).lean();
    const prefix = String(invSetting?.data?.prefix || 'GB').trim();
    const seq = Number(invSetting?.data?.sequenceCounter || 1001 + (await Order.countDocuments()));
    const suffix = Date.now().toString().slice(-3);
    const orderId = `${prefix}-${seq}-${suffix}`;
    const invoiceNumber = `${prefix}-INV-${seq}-${suffix}`;
    const phone = normalizeBdPhone(inc.customer.phone || '');
    if (!phone) throw new AppError(400, 'Customer phone number is required to convert to an order');

    // Re-verify authoritative prices and deduct stock for matched products
    const convertedItems: any[] = [];
    for (const item of inc.items) {
      const prod = item.slug ? await Product.findOne({ slug: item.slug, isDeleted: false }) : null;
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = prod ? Number(prod.price) : Number(item.unitPrice);
      const unitCost = prod ? prod.costPrice || Math.round(unitPrice * 0.65) : Math.round(unitPrice * 0.65);

      if (prod) {
        const updated = await Product.findOneAndUpdate(
          { _id: prod._id, stock: { $gte: qty } },
          { $inc: { stock: -qty, salesCount: qty } },
          { new: true },
        );
        if (updated) {
          await StockLog.create({
            productId: prod._id,
            productTitle: prod.title,
            previousStock: updated.stock + qty,
            change: -qty,
            newStock: updated.stock,
            reason: 'ORDER_PLACED',
            orderId,
            updatedBy: req.user!.name,
          });
        }
      }

      convertedItems.push({
        productId: prod?._id || null,
        slug: item.slug,
        title: prod?.title || item.title,
        sku: prod?.sku || '',
        quantity: qty,
        unitPrice,
        unitCost,
        image: prod?.image || item.image,
      });
    }

    const subtotal = convertedItems.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const total = subtotal + Number(inc.deliveryCharge || 0);

    const order = await Order.create({
      orderId,
      invoiceNumber,
      customer: {
        name: inc.customer.name || 'Recovered Customer',
        phone,
        email: inc.customer.email || '',
        address: inc.customer.address || 'Dhaka',
        district: inc.customer.district || 'Dhaka',
        thana: inc.customer.thana || '',
      },
      items: convertedItems,
      financials: {
        subtotal,
        deliveryCharge: Number(inc.deliveryCharge || 0),
        discount: 0,
        paymentPlanDiscount: 0,
        partialAmount: 0,
        dueAmount: total,
        paidAmount: 0,
        total,
      },
      payment: { method: 'COD', plan: 'COD', status: 'UNPAID' },
      status: 'CONFIRMED',
      courier: { provider: 'STEADFAST', isDispatched: false },
      fraudCheck: await computeFraudCheckForPhone(phone),
      source: 'PHONE',
      internalNote: `Recovered from incomplete checkout ${inc.checkoutId}`,
      statusHistory: [{ status: 'CONFIRMED', note: 'Converted from incomplete checkout', updatedBy: req.user!.name, at: new Date() }],
    });

    inc.status = 'converted';
    inc.convertedOrderId = order.orderId;
    await inc.save();

    void notifyOrderCreated(order);

    sendResponse(res, { statusCode: 201, success: true, message: 'Converted to order', data: order });
  }),
);

// DELETE /api/v1/incomplete-checkouts/:id
router.delete(
  '/:id',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    await IncompleteCheckout.findByIdAndDelete(req.params.id);
    sendResponse(res, { statusCode: 200, success: true, message: 'Deleted' });
  }),
);

export const incompleteCheckoutRoutes = router;
