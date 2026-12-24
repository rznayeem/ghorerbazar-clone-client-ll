import { Router } from 'express';
import bcrypt from 'bcryptjs';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import config from '../../config/index.js';
import { User } from './user.model.js';
import { SupportTicket, AgentApplication } from '../cms/cms.models.js';
import { verifyAuth, verifyRole, ROLE_PERMISSIONS } from '../../middlewares/verifyAuth.js';
import { logActivity } from '../settings/setting.model.js';

const router = Router();

// ─── CUSTOMER SELF-SERVICE ENDPOINTS ────────────────────────────────────────

// Addresses
router.get(
  '/me/addresses',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id).select('addresses');
    sendResponse(res, { statusCode: 200, success: true, data: user?.addresses || [] });
  }),
);

router.post(
  '/me/addresses',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw new AppError(404, 'User not found');
    if (req.body.isDefault) {
      user.addresses.forEach((a) => (a.isDefault = false));
    }
    user.addresses.push(req.body);
    await user.save();
    sendResponse(res, { statusCode: 201, success: true, message: 'Address saved', data: user.addresses });
  }),
);

router.delete(
  '/me/addresses/:addressId',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw new AppError(404, 'User not found');
    user.addresses = user.addresses.filter((a) => String(a._id) !== req.params.addressId);
    await user.save();
    sendResponse(res, { statusCode: 200, success: true, message: 'Address removed', data: user.addresses });
  }),
);

// Wishlist
router.get(
  '/me/wishlist',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id).populate('wishlist');
    sendResponse(res, { statusCode: 200, success: true, data: user?.wishlist || [] });
  }),
);

router.post(
  '/me/wishlist/:productId',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw new AppError(404, 'User not found');
    const pid = req.params.productId;
    const exists = user.wishlist.some((id) => String(id) === pid);
    if (exists) {
      user.wishlist = user.wishlist.filter((id) => String(id) !== pid);
    } else {
      user.wishlist.push(pid as any);
    }
    await user.save();
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: exists ? 'Removed from wishlist' : 'Added to wishlist',
      data: { wished: !exists, count: user.wishlist.length },
    });
  }),
);

// Special Days (/special-day)
router.get(
  '/me/special-days',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id).select('specialDays');
    sendResponse(res, { statusCode: 200, success: true, data: user?.specialDays || [] });
  }),
);

router.post(
  '/me/special-days',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw new AppError(404, 'User not found');
    user.specialDays.push(req.body);
    await user.save();
    sendResponse(res, { statusCode: 201, success: true, message: 'Special day saved', data: user.specialDays });
  }),
);

router.delete(
  '/me/special-days/:dayId',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw new AppError(404, 'User not found');
    user.specialDays = user.specialDays.filter((d) => String(d._id) !== req.params.dayId);
    await user.save();
    sendResponse(res, { statusCode: 200, success: true, message: 'Special day removed', data: user.specialDays });
  }),
);

// Support Tickets (/support/tickets)
router.get(
  '/me/tickets',
  verifyAuth,
  catchAsync(async (req, res) => {
    const tickets = await SupportTicket.find({ userId: req.user!.id }).sort('-createdAt');
    sendResponse(res, { statusCode: 200, success: true, data: tickets });
  }),
);

router.post(
  '/me/tickets',
  verifyAuth,
  catchAsync(async (req, res) => {
    const { subject, message, orderId } = req.body;
    if (!subject || !message) throw new AppError(400, 'Subject and message are required');
    const ticket = await SupportTicket.create({
      ticketNumber: `TKT-${Date.now().toString().slice(-6)}`,
      userId: req.user!.id,
      subject,
      message,
      orderId: orderId || '',
      replies: [{ sender: req.user!.name || 'Customer', message, at: new Date() }],
    });
    sendResponse(res, { statusCode: 201, success: true, message: 'Support ticket created', data: ticket });
  }),
);

// Become Agent (/my/become-agent)
router.post(
  '/me/agent-application',
  verifyAuth,
  catchAsync(async (req, res) => {
    const app = await AgentApplication.create({
      userId: req.user!.id,
      ...req.body,
    });
    sendResponse(res, { statusCode: 201, success: true, message: 'Agent application submitted', data: app });
  }),
);

// ─── ADMIN USERS & ROLES (/admin/users) ────────────────────────────────────

router.get(
  '/admin/roles',
  verifyAuth,
  verifyRole('admin', 'manager'),
  (_req, res) => {
    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: [
        {
          role: 'admin',
          label: 'Admin',
          description: 'Full access including settings, integrations and user management.',
          permissions: ROLE_PERMISSIONS.admin,
        },
        {
          role: 'manager',
          label: 'Manager',
          description: 'Products, orders, coupons, reports and store settings.',
          permissions: ROLE_PERMISSIONS.manager,
        },
        {
          role: 'staff',
          label: 'Staff',
          description: 'View products and work on orders only.',
          permissions: ROLE_PERMISSIONS.staff,
        },
      ],
    });
  },
);

router.get(
  '/admin/staff',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const { search, role, status } = req.query;
    const filter: any = {
      isDeleted: false,
      role: { $in: ['admin', 'manager', 'staff'] },
    };
    if (role && role !== 'all') filter.role = role;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }];
    }
    const users = await User.find(filter).sort('-createdAt');
    sendResponse(res, { statusCode: 200, success: true, data: users });
  }),
);

router.post(
  '/admin/staff',
  verifyAuth,
  verifyRole('admin'),
  catchAsync(async (req, res) => {
    const { fullName, email, password, avatarUrl, role, roles, isActive } = req.body;
    if (!fullName || !email || !password) {
      throw new AppError(400, 'Full name, email, and password are required');
    }
    const existing = await User.findOne({ email: String(email).toLowerCase().trim(), isDeleted: false });
    if (existing) throw new AppError(409, 'Email already registered');

    const chosenRole = role || (Array.isArray(roles) && roles[0]) || 'staff';
    const hashedPassword = await bcrypt.hash(password, config.bcrypt_salt_rounds);
    const created = await User.create({
      fullName,
      email: String(email).toLowerCase().trim(),
      password: hashedPassword,
      avatarUrl: avatarUrl || '',
      role: chosenRole,
      roles: Array.isArray(roles) && roles.length ? roles : [chosenRole],
      isActive: isActive !== false,
    });

    await logActivity({
      channel: 'auth',
      action: 'staff.create',
      details: `Created staff user ${created.email} (${created.role})`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    sendResponse(res, { statusCode: 201, success: true, message: 'Staff account created', data: created });
  }),
);

router.put(
  '/admin/staff/:id',
  verifyAuth,
  verifyRole('admin'),
  catchAsync(async (req, res) => {
    const { fullName, email, password, avatarUrl, role, roles, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError(404, 'Staff user not found');

    if (fullName) user.fullName = fullName;
    if (email) user.email = String(email).toLowerCase().trim();
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
    if (role) user.role = role;
    if (Array.isArray(roles) && roles.length) {
      user.roles = roles;
      if (!role) user.role = roles[0];
    }
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (password && String(password).length >= 6) {
      user.password = await bcrypt.hash(password, config.bcrypt_salt_rounds);
    }
    await user.save();

    await logActivity({
      channel: 'auth',
      action: 'staff.update',
      details: `Updated staff user ${user.email}`,
      userId: req.user!.id,
      userName: req.user!.name,
      userEmail: req.user!.email,
      ipAddress: req.ip,
    });

    sendResponse(res, { statusCode: 200, success: true, message: 'Staff account updated', data: user });
  }),
);

router.delete(
  '/admin/staff/:id',
  verifyAuth,
  verifyRole('admin'),
  catchAsync(async (req, res) => {
    if (String(req.params.id) === String(req.user!.id)) {
      throw new AppError(400, 'You cannot delete your own account');
    }
    await User.findByIdAndUpdate(req.params.id, { isDeleted: true, isActive: false });
    sendResponse(res, { statusCode: 200, success: true, message: 'Staff account deleted' });
  }),
);

export const usersRoutes = router;
