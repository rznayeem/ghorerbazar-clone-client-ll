import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import { Order } from '../orders/order.model.js';
import { BlockedCustomer } from './blockedCustomer.model.js';
import { computeFraudCheckForPhone } from './fraudCheck.util.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';
import { logActivity } from '../settings/setting.model.js';

const router = Router();

// GET /api/v1/customers (Admin Customer CRM list aggregated from Orders)
router.get(
  '/',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const matchStage: any = { isDeleted: false };
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      matchStage.$or = [
        { 'customer.name': rx },
        { 'customer.phone': rx },
        { 'customer.email': rx },
        { 'customer.district': rx },
      ];
    }

    const customers = await Order.aggregate([
      { $match: matchStage },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$customer.phone',
          name: { $first: '$customer.name' },
          phone: { $first: '$customer.phone' },
          email: { $first: '$customer.email' },
          district: { $first: '$customer.district' },
          address: { $first: '$customer.address' },
          ordersCount: { $sum: 1 },
          totalSpent: { $sum: '$financials.total' },
          firstOrderAt: { $min: '$createdAt' },
          lastOrderAt: { $max: '$createdAt' },
        },
      },
      { $sort: { lastOrderAt: -1 } },
      { $limit: 200 },
    ]);

    const blockedSet = new Set(
      (await BlockedCustomer.find({ isActive: true }).select('phone').lean()).map((b) => b.phone),
    );

    const data = customers.map((c) => ({
      ...c,
      isBlocked: blockedSet.has(c.phone),
    }));

    sendResponse(res, { statusCode: 200, success: true, data });
  }),
);

// GET /api/v1/customers/fraud-check?phone=... & POST /api/v1/customers/fraud-check
router.get(
  '/fraud-check',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const phone = String(req.query.phone || '').trim();
    if (!phone) throw new AppError(400, 'Phone number is required');
    const result = await computeFraudCheckForPhone(phone);
    const localOrders = await Order.find({ isDeleted: false, 'customer.phone': new RegExp(phone.slice(-10) + '$') })
      .sort('-createdAt')
      .limit(10)
      .select('orderId status financials.total createdAt customer.name customer.district')
      .lean();
    const isBlocked = Boolean(await BlockedCustomer.findOne({ phone, isActive: true }));
    sendResponse(res, { statusCode: 200, success: true, data: { ...result, isBlocked, localOrders } });
  }),
);

router.post(
  '/fraud-check',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const phone = String(req.body.phone || '').trim();
    if (!phone) throw new AppError(400, 'Phone number is required');
    const result = await computeFraudCheckForPhone(phone);
    const isBlocked = Boolean(await BlockedCustomer.findOne({ phone, isActive: true }));
    sendResponse(res, { statusCode: 200, success: true, data: { ...result, isBlocked } });
  }),
);

// Blocked Customers CRUD (/admin/blocked-customers)
router.get(
  '/blocked',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const filter: any = { isActive: true };
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ phone: rx }, { email: rx }, { name: rx }, { reason: rx }, { ipAddress: rx }];
    }
    const list = await BlockedCustomer.find(filter).sort('-createdAt').lean();
    sendResponse(res, { statusCode: 200, success: true, data: list });
  }),
);

router.post(
  '/blocked',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    const { phone, email, ipAddress, name, reason } = req.body;
    if (!phone && !email && !ipAddress) {
      throw new AppError(400, 'Provide at least a phone number, email, or IP address to block');
    }
    const created = await BlockedCustomer.create({
      phone: phone?.trim(),
      email: email?.trim()?.toLowerCase(),
      ipAddress: ipAddress?.trim(),
      name: name?.trim() || '',
      reason: reason || 'Blocked by admin',
      blockedBy: req.user!.name || req.user!.email,
      isActive: true,
    });
    await logActivity({
      channel: 'customers',
      severity: 'warning',
      action: 'customer.blocked',
      details: `Blocked ${phone || email || ipAddress}: ${created.reason}`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });
    sendResponse(res, { statusCode: 201, success: true, message: 'Customer blocked', data: created });
  }),
);

router.delete(
  '/blocked/:id',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (req, res) => {
    await BlockedCustomer.findByIdAndDelete(req.params.id);
    sendResponse(res, { statusCode: 200, success: true, message: 'Customer unblocked' });
  }),
);

export const customersRoutes = router;
