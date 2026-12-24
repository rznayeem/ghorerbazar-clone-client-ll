import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import { Order } from './order.model.js';
import { Product } from '../products/product.model.js';
import { Combo } from '../combos/combo.model.js';
import { Coupon } from '../coupons/coupon.model.js';
import { BlockedCustomer } from '../customers/blockedCustomer.model.js';
import { IncompleteCheckout } from '../incomplete-checkouts/incompleteCheckout.model.js';
import { StockLog } from '../reviews/review.model.js';
import { SiteSetting, logActivity } from '../settings/setting.model.js';
import { optionalAuth, verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { computeFraudCheckForPhone, normalizeBdPhone } from '../customers/fraudCheck.util.js';
import {
  dispatchOrderToCourier,
  dispatchWebhooks,
  initiateSslCommerzSession,
  notifyOrderCreated,
  notifyOrderDispatched,
  syncCourierDeliveryStatus,
  validateSslCommerzTransaction,
} from '../../lib/integrations.service.js';
import config from '../../config/index.js';

const router = Router();

async function generateOrderIds() {
  const updated = await SiteSetting.findOneAndUpdate(
    { group: 'invoice' },
    { $inc: { 'data.sequenceCounter': 1 } },
    { new: true },
  ).lean();

  const prefix = String(updated?.data?.prefix || 'GB').trim();
  const startNum = Number(updated?.data?.startingNumber || 1001);
  let seq = Number(updated?.data?.sequenceCounter || 0);
  if (seq < startNum) {
    const count = await Order.countDocuments();
    seq = startNum + count;
    await SiteSetting.updateOne({ group: 'invoice' }, { $set: { 'data.sequenceCounter': seq } });
  }

  let orderId = `${prefix}-${seq}`;
  let invoiceNumber = `${prefix}-INV-${seq}`;
  const exists = await Order.exists({ $or: [{ orderId }, { invoiceNumber }] });
  if (exists) {
    const suffix = Date.now().toString().slice(-4);
    orderId = `${prefix}-${seq}-${suffix}`;
    invoiceNumber = `${prefix}-INV-${seq}-${suffix}`;
  }
  return { orderId, invoiceNumber };
}

// POST /api/v1/orders (Storefront Checkout & Landing Page Checkout)
router.post(
  '/',
  optionalAuth,
  catchAsync(async (req, res) => {
    const {
      customer,
      billing,
      items,
      couponCode,
      paymentMethod = 'COD',
      paymentPlan = 'COD',
      paymentTransactionId,
      paymentSenderPhone,
      customerNote = '',
      source = 'WEB',
      landingPageSlug,
      sessionKey,
    } = req.body;

    if (!customer?.name || !customer?.phone || !customer?.address) {
      throw new AppError(400, 'Customer name, phone number, and delivery address are required');
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError(400, 'Your cart is empty');
    }

    const cleanPhone = normalizeBdPhone(String(customer.phone).trim());
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      throw new AppError(400, 'Please provide a valid 11-digit Bangladeshi mobile number (e.g. 017XXXXXXXX)');
    }

    const blocked = await BlockedCustomer.findOne({
      isActive: true,
      $or: [
        { phone: cleanPhone },
        { phone: String(customer.phone).trim() },
        ...(customer.email ? [{ email: String(customer.email).toLowerCase() }] : []),
        ...(req.ip ? [{ ipAddress: req.ip }] : []),
      ],
    });
    if (blocked) {
      throw new AppError(403, 'Unable to place order with this contact information. Please contact customer support.');
    }

    // Resolve authoritative pricing & validate live stock strictly on the server (never trust client prices)
    let subtotal = 0;
    const orderItems: any[] = [];
    const stockDeductions: { type: 'product' | 'combo'; id: any; title: string; qty: number; prevStock: number; newStock: number }[] = [];

    for (const raw of items) {
      const qty = Math.max(1, Math.min(99, Math.floor(Number(raw.quantity || 1))));
      let prod = raw.productId ? await Product.findOne({ _id: raw.productId, isDeleted: false, status: 'active' }).catch(() => null) : null;
      if (!prod && raw.slug) prod = await Product.findOne({ slug: raw.slug, isDeleted: false, status: 'active' });

      if (prod) {
        let unitPrice = Number(prod.price);
        if (raw.variation && Array.isArray(prod.variations) && prod.variations.length > 0) {
          const matchedVar = prod.variations.find(
            (v: any) =>
              v.active !== false &&
              (v.label === raw.variation || v.size === raw.variation || `${v.color || ''} ${v.size || ''}`.trim() === raw.variation),
          );
          if (matchedVar && Number(matchedVar.price) > 0) {
            unitPrice = Number(matchedVar.price);
          }
        }
        const unitCost = prod.costPrice || Math.round(unitPrice * 0.65);

        // Atomic stock check & decrement to prevent overselling under concurrent orders
        const updatedProd = await Product.findOneAndUpdate(
          { _id: prod._id, stock: { $gte: qty } },
          { $inc: { stock: -qty, salesCount: qty } },
          { new: true },
        );
        if (!updatedProd) {
          // Roll back any earlier deductions in this request
          for (const d of stockDeductions) {
            if (d.type === 'product') {
              await Product.updateOne({ _id: d.id }, { $inc: { stock: d.qty, salesCount: -d.qty } });
            } else {
              await Combo.updateOne({ _id: d.id }, { $inc: { stock: d.qty } });
            }
          }
          throw new AppError(400, `Insufficient stock for "${prod.title}" (available: ${prod.stock})`);
        }

        stockDeductions.push({
          type: 'product',
          id: prod._id,
          title: prod.title,
          qty,
          prevStock: updatedProd.stock + qty,
          newStock: updatedProd.stock,
        });

        subtotal += unitPrice * qty;
        orderItems.push({
          productId: prod._id,
          slug: prod.slug,
          title: prod.title,
          sku: prod.sku || '',
          variation: raw.variation || '',
          quantity: qty,
          unitPrice,
          unitCost,
          image: prod.image || '',
        });
        continue;
      }

      // Check Combos collection
      let combo = raw.productId ? await Combo.findOne({ _id: raw.productId, status: 'active' }).catch(() => null) : null;
      if (!combo && raw.slug) combo = await Combo.findOne({ slug: raw.slug, status: 'active' });
      if (!combo) {
        for (const d of stockDeductions) {
          if (d.type === 'product') {
            await Product.updateOne({ _id: d.id }, { $inc: { stock: d.qty, salesCount: -d.qty } });
          } else {
            await Combo.updateOne({ _id: d.id }, { $inc: { stock: d.qty } });
          }
        }
        throw new AppError(400, `Item "${raw.title || raw.slug || 'Unknown'}" is no longer available`);
      }

      const updatedCombo = await Combo.findOneAndUpdate(
        { _id: combo._id, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true },
      );
      if (!updatedCombo) {
        for (const d of stockDeductions) {
          if (d.type === 'product') {
            await Product.updateOne({ _id: d.id }, { $inc: { stock: d.qty, salesCount: -d.qty } });
          } else {
            await Combo.updateOne({ _id: d.id }, { $inc: { stock: d.qty } });
          }
        }
        throw new AppError(400, `Insufficient stock for combo "${combo.title}" (available: ${combo.stock})`);
      }

      stockDeductions.push({
        type: 'combo',
        id: combo._id,
        title: combo.title,
        qty,
        prevStock: updatedCombo.stock + qty,
        newStock: updatedCombo.stock,
      });

      const unitPrice = Number(combo.price);
      subtotal += unitPrice * qty;
      orderItems.push({
        productId: null,
        slug: combo.slug,
        title: combo.title,
        sku: `COMBO-${combo.slug.slice(0, 8).toUpperCase()}`,
        variation: 'Combo Pack',
        quantity: qty,
        unitPrice,
        unitCost: Math.round(unitPrice * 0.65),
        image: combo.image || '',
      });
    }

    // Authoritative server-side shipping calculation from Admin Shipping Settings
    const shipSetting = await SiteSetting.findOne({ group: 'shipping' }).lean();
    const shipCfg = shipSetting?.data || {
      insideDhaka: 70,
      outsideDhaka: 130,
      freeThreshold: 2500,
      flatRateEnabled: false,
      flatRate: 80,
    };

    const isDhaka = String(customer.district || '').toLowerCase() === 'dhaka';
    let deliveryCharge = shipCfg.flatRateEnabled
      ? Number(shipCfg.flatRate || 80)
      : isDhaka
        ? Number(shipCfg.insideDhaka ?? 70)
        : Number(shipCfg.outsideDhaka ?? 130);

    if (Number(shipCfg.freeThreshold || 0) > 0 && subtotal >= Number(shipCfg.freeThreshold)) {
      deliveryCharge = 0;
    }

    // Coupon validation
    let couponDiscount = 0;
    let appliedCoupon: { code?: string; discount: number } = { discount: 0 };
    if (couponCode) {
      const cp = await Coupon.findOne({
        code: String(couponCode).toUpperCase().trim(),
        status: 'active',
        isDeleted: false,
      });
      if (cp) {
        const notExpired = !cp.expiresAt || cp.expiresAt.getTime() > Date.now();
        const underLimit = !cp.usageLimit || cp.usedCount < cp.usageLimit;
        const meetsMin = subtotal >= (cp.minOrderAmount || 0);
        if (notExpired && underLimit && meetsMin) {
          couponDiscount =
            cp.discountType === 'percentage'
              ? Math.round((subtotal * cp.discountValue) / 100)
              : Math.min(subtotal, cp.discountValue);
          if (cp.maxDiscountAmount && couponDiscount > cp.maxDiscountAmount) {
            couponDiscount = cp.maxDiscountAmount;
          }
          appliedCoupon = { code: cp.code, discount: couponDiscount };
          cp.usedCount += 1;
          await cp.save();
        }
      }
    }

    // Payment settings & COD max order validation
    const paySetting = await SiteSetting.findOne({ group: 'payment' }).lean();
    const payCfg = paySetting?.data || {};
    const onlineDiscPct = payCfg.onlineDiscountEnabled ? Number(payCfg.onlineDiscountPercent || 0) : 0;
    let paymentPlanDiscount = 0;
    if (paymentMethod !== 'COD' && paymentPlan === 'FULL_ADVANCE' && onlineDiscPct > 0) {
      paymentPlanDiscount = Math.round(((subtotal - couponDiscount) * onlineDiscPct) / 100);
    }

    const total = Math.max(0, subtotal + deliveryCharge - couponDiscount - paymentPlanDiscount);
    if (paymentMethod === 'COD' && Number(payCfg.codMaxAmount || 0) > 0 && total > Number(payCfg.codMaxAmount)) {
      // Rollback stock before rejecting
      for (const d of stockDeductions) {
        if (d.type === 'product') {
          await Product.updateOne({ _id: d.id }, { $inc: { stock: d.qty, salesCount: -d.qty } });
        } else {
          await Combo.updateOne({ _id: d.id }, { $inc: { stock: d.qty } });
        }
      }
      throw new AppError(
        400,
        `Cash on Delivery is available up to ৳${payCfg.codMaxAmount}. Please select an online payment option for this order.`,
      );
    }

    // Never mark an unverified online payment as PAID until confirmed by gateway callback or admin TrxID verification
    let expectedOnlineAmount = 0;
    if (paymentMethod !== 'COD') {
      if (paymentPlan === 'PARTIAL_50') expectedOnlineAmount = Math.round(total * 0.5);
      else if (paymentPlan === 'PARTIAL_75') expectedOnlineAmount = Math.round(total * 0.75);
      else expectedOnlineAmount = total;
    }

    const { orderId, invoiceNumber } = await generateOrderIds();
    const fraudSummary = await computeFraudCheckForPhone(cleanPhone);

    const order = await Order.create({
      orderId,
      invoiceNumber,
      userId: req.user?.id || null,
      customer: {
        name: String(customer.name).trim(),
        phone: cleanPhone,
        email: customer.email ? String(customer.email).trim().toLowerCase() : '',
        address: String(customer.address).trim(),
        district: customer.district || 'Dhaka',
        thana: customer.thana || '',
        country: customer.country || 'BANGLADESH',
      },
      billing: billing || undefined,
      items: orderItems,
      coupon: appliedCoupon,
      financials: {
        subtotal,
        deliveryCharge,
        discount: couponDiscount,
        paymentPlanDiscount,
        partialAmount: expectedOnlineAmount,
        dueAmount: total,
        paidAmount: 0,
        total,
      },
      payment: {
        method: paymentMethod,
        plan: paymentMethod === 'COD' ? 'COD' : paymentPlan,
        status: 'UNPAID',
        transactionId: paymentTransactionId ? String(paymentTransactionId).trim() : undefined,
        senderPhone: paymentSenderPhone ? normalizeBdPhone(String(paymentSenderPhone)) : undefined,
      },
      status: 'PENDING',
      courier: { provider: 'STEADFAST', isDispatched: false },
      fraudCheck: fraudSummary,
      source,
      landingPageSlug: landingPageSlug || undefined,
      customerNote,
      statusHistory: [
        {
          status: 'PENDING',
          note: paymentTransactionId
            ? `Order placed with ${paymentMethod} TrxID: ${String(paymentTransactionId).trim()} (awaiting verification)`
            : 'Order placed by customer',
          updatedBy: customer.name,
          at: new Date(),
        },
      ],
    });

    // Record stock audit logs
    for (const d of stockDeductions) {
      if (d.type === 'product') {
        await StockLog.create({
          productId: d.id,
          productTitle: d.title,
          previousStock: d.prevStock,
          change: -d.qty,
          newStock: d.newStock,
          reason: 'ORDER_PLACED',
          orderId: order.orderId,
          updatedBy: customer.name,
        });
      }
    }

    // Attempt live SSLCommerz payment session if customer chose ONLINE / SSLCOMMERZ and gateway is configured
    let paymentGatewayUrl: string | null = null;
    if ((paymentMethod === 'ONLINE' || paymentMethod === 'SSLCOMMERZ') && expectedOnlineAmount > 0) {
      try {
        const apiOrigin = `${req.protocol}://${req.get('host')}`;
        paymentGatewayUrl = await initiateSslCommerzSession(order, expectedOnlineAmount, apiOrigin);
        if (paymentGatewayUrl) {
          order.payment.gatewayUrl = paymentGatewayUrl;
          await order.save();
        }
      } catch (err: any) {
        await logActivity({
          channel: 'orders',
          severity: 'warning',
          action: 'payment.sslcommerz_init_failed',
          details: `SSLCommerz init failed for ${order.orderId}: ${err?.message}`,
        });
      }
    }

    // Mark matching incomplete checkout as converted
    if (sessionKey || cleanPhone) {
      await IncompleteCheckout.updateMany(
        {
          status: { $in: ['open', 'contacted'] },
          $or: [...(sessionKey ? [{ sessionKey }] : []), { 'customer.phone': cleanPhone }],
        },
        { status: 'converted', convertedOrderId: order.orderId },
      );
    }

    await logActivity({
      channel: 'orders',
      action: 'order.created',
      details: `New ${source} order ${order.orderId} by ${customer.name} (${cleanPhone}) — ৳${total}`,
      userName: customer.name,
      ipAddress: req.ip,
    });

    // Fire real Telegram, Email, SMS & Outbound Webhook notifications in background
    void notifyOrderCreated(order);

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: 'Order placed successfully',
      data: { ...order.toObject(), paymentGatewayUrl },
    });
  }),
);

// ─── SSLCOMMERZ LIVE PAYMENT GATEWAY CALLBACKS ──────────────────────────────
router.post(
  '/payment/sslcommerz/success',
  catchAsync(async (req, res) => {
    const { tran_id, val_id, amount } = req.body;
    const order = await Order.findOne({ orderId: tran_id, isDeleted: false });
    if (!order) return res.redirect(`${config.client_url}/checkout?payment=not_found`);

    try {
      const validated = await validateSslCommerzTransaction(String(val_id || ''));
      const paidAmt = Math.round(Number(validated.amount || amount || 0));
      order.financials.paidAmount = Math.min(order.financials.total, (order.financials.paidAmount || 0) + paidAmt);
      order.financials.dueAmount = Math.max(0, order.financials.total - order.financials.paidAmount);
      order.payment.status = order.financials.dueAmount === 0 ? 'PAID' : 'PARTIAL';
      order.payment.transactionId = String(validated.bank_tran_id || val_id);
      order.payment.verifiedAt = new Date();
      order.status = order.status === 'PENDING' ? 'CONFIRMED' : order.status;
      order.statusHistory.push({
        status: order.status,
        note: `SSLCommerz payment verified (৳${paidAmt}, Val ID: ${val_id})`,
        updatedBy: 'SSLCommerz IPN',
        at: new Date(),
      });
      await order.save();
      return res.redirect(`${config.client_url}/track/order?id=${encodeURIComponent(order.orderId)}&payment=success`);
    } catch {
      return res.redirect(`${config.client_url}/track/order?id=${encodeURIComponent(order.orderId)}&payment=verification_failed`);
    }
  }),
);

router.post('/payment/sslcommerz/fail', (req, res) => {
  const tranId = encodeURIComponent(String(req.body?.tran_id || ''));
  return res.redirect(`${config.client_url}/track/order?id=${tranId}&payment=failed`);
});

router.post('/payment/sslcommerz/cancel', (req, res) => {
  const tranId = encodeURIComponent(String(req.body?.tran_id || ''));
  return res.redirect(`${config.client_url}/track/order?id=${tranId}&payment=cancelled`);
});

router.post(
  '/payment/sslcommerz/ipn',
  catchAsync(async (req, res) => {
    const { tran_id, val_id, status } = req.body;
    if (status !== 'VALID' || !tran_id || !val_id) return res.status(200).json({ ok: true });
    const order = await Order.findOne({ orderId: tran_id, isDeleted: false });
    if (order && order.payment.status !== 'PAID') {
      const validated = await validateSslCommerzTransaction(String(val_id));
      const paidAmt = Math.round(Number(validated.amount || 0));
      order.financials.paidAmount = Math.min(order.financials.total, paidAmt);
      order.financials.dueAmount = Math.max(0, order.financials.total - order.financials.paidAmount);
      order.payment.status = order.financials.dueAmount === 0 ? 'PAID' : 'PARTIAL';
      order.payment.transactionId = String(validated.bank_tran_id || val_id);
      order.payment.verifiedAt = new Date();
      await order.save();
    }
    return res.status(200).json({ ok: true });
  }),
);

// POST /api/v1/orders/pos (Admin POS Instant Order)
router.post(
  '/pos',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const {
      items,
      customerName = 'Walk-in Customer',
      phone = '01700000000',
      address = 'In-store POS',
      district = 'Dhaka',
      deliveryCharge = 0,
      discount = 0,
      paymentMethod = 'CASH',
      paidAmount,
      note = '',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError(400, 'Add at least one item to POS cart');
    }

    let subtotal = 0;
    const orderItems: any[] = [];
    for (const raw of items) {
      const prod = await Product.findById(raw.productId);
      if (!prod) continue;
      const qty = Math.max(1, Number(raw.quantity || 1));
      const unitPrice = Number(raw.unitPrice ?? prod.price);
      subtotal += unitPrice * qty;
      orderItems.push({
        productId: prod._id,
        slug: prod.slug,
        title: prod.title,
        sku: prod.sku || '',
        quantity: qty,
        unitPrice,
        unitCost: prod.costPrice || Math.round(prod.price * 0.65),
        image: prod.image,
      });
    }

    const total = Math.max(0, subtotal + Number(deliveryCharge) - Number(discount));
    const paid = paidAmount !== undefined ? Number(paidAmount) : total;
    const due = Math.max(0, total - paid);
    const { orderId, invoiceNumber } = await generateOrderIds();

    const order = await Order.create({
      orderId,
      invoiceNumber,
      customer: { name: customerName, phone, address, district, country: 'BANGLADESH' },
      items: orderItems,
      financials: {
        subtotal,
        deliveryCharge: Number(deliveryCharge),
        discount: Number(discount),
        paymentPlanDiscount: 0,
        partialAmount: paid,
        dueAmount: due,
        paidAmount: paid,
        total,
      },
      payment: {
        method: paymentMethod,
        plan: due === 0 ? 'FULL_ADVANCE' : 'COD',
        status: due === 0 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'UNPAID',
      },
      status: paymentMethod === 'CASH' && Number(deliveryCharge) === 0 ? 'DELIVERED' : 'CONFIRMED',
      courier: { provider: 'MANUAL', isDispatched: false },
      source: 'POS',
      internalNote: note,
      statusHistory: [
        {
          status: 'CONFIRMED',
          note: `POS sale created by ${req.user!.name}`,
          updatedBy: req.user!.name,
          at: new Date(),
        },
      ],
    });

    for (const item of orderItems) {
      const prod = await Product.findById(item.productId);
      if (prod) {
        const prev = prod.stock;
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.salesCount = (prod.salesCount || 0) + item.quantity;
        await prod.save();
        await StockLog.create({
          productId: prod._id,
          productTitle: prod.title,
          previousStock: prev,
          change: -item.quantity,
          newStock: prod.stock,
          reason: 'POS_SALE',
          orderId: order.orderId,
          updatedBy: req.user!.name,
        });
      }
    }

    await logActivity({
      channel: 'orders',
      action: 'pos.order_created',
      details: `POS order ${order.orderId} created — ৳${total}`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    sendResponse(res, { statusCode: 201, success: true, message: 'POS order completed', data: order });
  }),
);

// GET /api/v1/orders/track/:query (Public Live Order Tracking)
router.get(
  '/track/:query',
  catchAsync(async (req, res) => {
    const q = String(req.params.query || '').trim();
    const order = await Order.findOne({
      isDeleted: false,
      $or: [
        { orderId: new RegExp(`^${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        { invoiceNumber: new RegExp(`^${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        { 'courier.trackingCode': q },
      ],
    }).lean();

    if (!order) {
      throw new AppError(404, 'Order not found. Please check your order ID and try again.');
    }
    sendResponse(res, { statusCode: 200, success: true, data: order });
  }),
);

// GET /api/v1/orders/my (Logged-in Customer Orders)
router.get(
  '/my',
  verifyAuth,
  catchAsync(async (req, res) => {
    const filter: any = {
      isDeleted: false,
      $or: [{ userId: req.user!.id }, { 'customer.email': req.user!.email }],
    };
    if (req.query.status && req.query.status !== 'all') {
      filter.status = String(req.query.status).toUpperCase();
    }
    const orders = await Order.find(filter).sort('-createdAt').lean();
    sendResponse(res, { statusCode: 200, success: true, data: orders });
  }),
);

// GET /api/v1/orders (Admin Order List with full filters)
router.get(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const { search, status, paymentMethod, district, dateFrom, dateTo, page = 1, limit = 30 } = req.query;
    const filter: any = { isDeleted: false };

    if (status && status !== 'all') filter.status = String(status).toUpperCase();
    if (paymentMethod && paymentMethod !== 'all') filter['payment.method'] = String(paymentMethod).toUpperCase();
    if (district && district !== 'all') filter['customer.district'] = String(district);
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(String(dateFrom));
      if (dateTo) {
        const end = new Date(String(dateTo));
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { orderId: rx },
        { invoiceNumber: rx },
        { 'customer.name': rx },
        { 'customer.phone': rx },
        { 'customer.district': rx },
      ];
    }

    const p = Math.max(1, Number(page));
    const l = Math.min(200, Math.max(1, Number(limit)));
    const [orders, total] = await Promise.all([
      Order.find(filter).sort('-createdAt').skip((p - 1) * l).limit(l).lean(),
      Order.countDocuments(filter),
    ]);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      meta: { page: p, limit: l, total, totalPage: Math.ceil(total / l) },
      data: orders,
    });
  }),
);

// GET /api/v1/orders/:id
router.get(
  '/:id',
  verifyAuth,
  catchAsync(async (req, res) => {
    const id = String(req.params.id);
    const order = await Order.findOne({
      isDeleted: false,
      $or: [{ _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : undefined }, { orderId: id }],
    }).lean();
    if (!order) throw new AppError(404, 'Order not found');
    sendResponse(res, { statusCode: 200, success: true, data: order });
  }),
);

// PATCH /api/v1/orders/:id/status (Admin Order Status & Note update)
router.patch(
  '/:id/status',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const { status, internalNote, paymentStatus } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order || order.isDeleted) throw new AppError(404, 'Order not found');

    const prevStatus = order.status;
    if (status) order.status = status;
    if (internalNote !== undefined) order.internalNote = internalNote;
    if (paymentStatus) order.payment.status = paymentStatus;
    if (status === 'DELIVERED') {
      order.payment.status = 'PAID';
      order.financials.paidAmount = order.financials.total;
      order.financials.dueAmount = 0;
    }

    order.statusHistory.push({
      status: order.status,
      note: internalNote || `Status changed ${prevStatus} → ${order.status}`,
      updatedBy: req.user!.name || req.user!.email,
      at: new Date(),
    });
    await order.save();

    // Restock if newly cancelled/returned
    if ((status === 'CANCELLED' || status === 'RETURNED') && prevStatus !== 'CANCELLED' && prevStatus !== 'RETURNED') {
      for (const item of order.items) {
        if (item.productId) {
          const prod = await Product.findById(item.productId);
          if (prod) {
            const prev = prod.stock;
            prod.stock += item.quantity;
            await prod.save();
            await StockLog.create({
              productId: prod._id,
              productTitle: prod.title,
              previousStock: prev,
              change: item.quantity,
              newStock: prod.stock,
              reason: 'ORDER_CANCELLED',
              orderId: order.orderId,
              updatedBy: req.user!.name,
            });
          }
        }
      }
    }

    await logActivity({
      channel: 'orders',
      action: 'order.status_updated',
      details: `Order ${order.orderId}: ${prevStatus} → ${order.status}`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    void dispatchWebhooks('order.updated', {
      orderId: order.orderId,
      previousStatus: prevStatus,
      status: order.status,
      paymentStatus: order.payment.status,
    });

    sendResponse(res, { statusCode: 200, success: true, message: 'Order updated', data: order });
  }),
);

// POST /api/v1/orders/:id/dispatch (Live Courier Dispatch: Steadfast / Pathao / RedX / Manual)
router.post(
  '/:id/dispatch',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const {
      courier = 'STEADFAST',
      trackingCode,
      consignmentId,
      recipientCity,
      recipientZone,
      recipientArea,
      deliveryAreaId,
      weightKg,
    } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order || order.isDeleted) throw new AppError(404, 'Order not found');

    const provider = String(courier).toUpperCase() as 'STEADFAST' | 'PATHAO' | 'REDX' | 'MANUAL';
    const result = await dispatchOrderToCourier(order, provider, {
      trackingCode,
      consignmentId,
      recipientCity,
      recipientZone,
      recipientArea,
      deliveryAreaId,
      weightKg,
    });

    order.courier = {
      provider: result.provider,
      consignmentId: result.consignmentId,
      trackingCode: result.trackingCode,
      courierStatus: result.courierStatus,
      isDispatched: true,
      dispatchedAt: new Date(),
      deliveryFee: result.deliveryFee,
    };
    if (order.status === 'PENDING' || order.status === 'CONFIRMED' || order.status === 'PROCESSING' || order.status === 'PACKED') {
      order.status = 'SHIPPED';
    }
    order.statusHistory.push({
      status: order.status,
      note: `Dispatched via ${result.provider}${result.trackingCode ? ` (Tracking: ${result.trackingCode})` : ''}`,
      updatedBy: req.user!.name,
      at: new Date(),
    });
    await order.save();

    await logActivity({
      channel: 'orders',
      action: 'order.dispatched',
      details: `Dispatched ${order.orderId} via ${result.provider}${result.trackingCode ? ` (${result.trackingCode})` : ''}`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    void notifyOrderDispatched(order);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: `Dispatched via ${result.provider}${result.trackingCode ? ` (${result.trackingCode})` : ''}`,
      data: order,
    });
  }),
);

// POST /api/v1/orders/:id/sync-courier (Live Delivery Status Sync from Steadfast / Pathao / RedX)
router.post(
  '/:id/sync-courier',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order || order.isDeleted) throw new AppError(404, 'Order not found');

    const live = await syncCourierDeliveryStatus(order);
    order.courier.courierStatus = live.courierStatus;
    if (live.mappedOrderStatus && order.status !== live.mappedOrderStatus) {
      const prevStatus = order.status;
      order.status = live.mappedOrderStatus;
      if (live.mappedOrderStatus === 'DELIVERED') {
        order.payment.status = 'PAID';
        order.financials.paidAmount = order.financials.total;
        order.financials.dueAmount = 0;
      }
      order.statusHistory.push({
        status: order.status,
        note: `Courier status synced (${order.courier.provider}: ${live.courierStatus}, ${prevStatus} → ${order.status})`,
        updatedBy: req.user!.name || 'Courier Sync',
        at: new Date(),
      });
    }
    await order.save();

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: `Live courier status: ${live.courierStatus}`,
      data: order,
    });
  }),
);

// POST /api/v1/orders/:id/check-fraud (Refresh Courier Ratio for one order)
router.post(
  '/:id/check-fraud',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError(404, 'Order not found');
    order.fraudCheck = await computeFraudCheckForPhone(order.customer.phone);
    await order.save();
    sendResponse(res, { statusCode: 200, success: true, data: order.fraudCheck });
  }),
);

// POST /api/v1/orders/bulk-delete
router.post(
  '/bulk-delete',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) throw new AppError(400, 'Select at least one order');
    await Order.updateMany({ _id: { $in: ids } }, { isDeleted: true });
    await logActivity({
      channel: 'orders',
      severity: 'warning',
      action: 'orders.bulk_delete',
      details: `Deleted ${ids.length} orders`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });
    sendResponse(res, { statusCode: 200, success: true, message: `${ids.length} order(s) deleted` });
  }),
);

export const ordersRoutes = router;
