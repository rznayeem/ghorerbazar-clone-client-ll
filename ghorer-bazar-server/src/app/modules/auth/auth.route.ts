import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import AppError from '../../errors/AppError.js';
import config from '../../config/index.js';
import { User } from '../users/user.model.js';
import { verifyAuth, ROLE_PERMISSIONS } from '../../middlewares/verifyAuth.js';
import { authLimiter } from '../../middlewares/rateLimiter.js';
import { SiteSetting, logActivity } from '../settings/setting.model.js';
import { sendSms } from '../../lib/integrations.service.js';
import { normalizeBdPhone } from '../customers/fraudCheck.util.js';

function hashOtp(code: string) {
  return crypto.createHash('sha256').update(`${code}:${config.jwt_access_secret}`).digest('hex');
}

const router = Router();

function signAccessToken(user: any) {
  const role = user.role || 'customer';
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      name: user.fullName,
      role,
      permissions: ROLE_PERMISSIONS[role] || [],
    },
    config.jwt_access_secret,
    { expiresIn: config.jwt_access_expires_in as any },
  );
}

function setAuthCookie(res: any, token: string) {
  res.cookie('accessToken', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.NODE_ENV === 'production',
    path: '/',
    maxAge: 10 * 24 * 60 * 60 * 1000,
  });
}

// POST /api/v1/auth/register
router.post(
  '/register',
  authLimiter,
  catchAsync(async (req, res) => {
    const { fullName, name, email, phone, password, referredBy } = req.body;
    const displayName = (fullName || name || '').trim();
    if (!displayName || !email || !password) {
      throw new AppError(400, 'Full name, email, and password are required');
    }
    const secDoc = await SiteSetting.findOne({ group: 'security' }).lean();
    const minPassLen = Math.max(6, Number(secDoc?.data?.passwordMinLength || 8));
    if (String(password).length < minPassLen) {
      throw new AppError(400, `Password must be at least ${minPassLen} characters`);
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim(), isDeleted: false });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, config.bcrypt_salt_rounds);
    const refCode = `GB${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const user = await User.create({
      fullName: displayName,
      email: String(email).toLowerCase().trim(),
      phone: phone ? String(phone).trim() : '',
      password: hashedPassword,
      role: 'customer',
      roles: ['customer'],
      referralCode: refCode,
      referredBy: referredBy || undefined,
      lastLoginAt: new Date(),
    });

    const token = signAccessToken(user);
    setAuthCookie(res, token);

    await logActivity({
      channel: 'auth',
      action: 'user.register',
      details: `New customer registered: ${user.email}`,
      userId: String(user._id),
      userName: user.fullName,
      userEmail: user.email,
      ipAddress: req.ip,
    });

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: 'Account created successfully',
      data: {
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          roles: user.roles,
          avatarUrl: user.avatarUrl,
          referralCode: user.referralCode,
        },
      },
    });
  }),
);

// POST /api/v1/auth/login
router.post(
  '/login',
  authLimiter,
  catchAsync(async (req, res) => {
    const { email, identifier, password } = req.body;
    const loginKey = (email || identifier || '').trim();
    if (!loginKey || !password) {
      throw new AppError(400, 'Email/phone and password are required');
    }

    const user = await User.findOne({
      isDeleted: false,
      $or: [{ email: loginKey.toLowerCase() }, { phone: loginKey }, { phone: normalizeBdPhone(loginKey) }],
    }).select('+password +failedLoginAttempts +lockedUntil');

    if (!user) {
      throw new AppError(401, 'Invalid email or password');
    }
    if (!user.isActive) {
      throw new AppError(403, 'Your account has been deactivated');
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const waitMins = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000));
      throw new AppError(429, `Too many failed login attempts. Try again in ${waitMins} minute(s).`);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const secDoc = await SiteSetting.findOne({ group: 'security' }).lean();
      const maxAttempts = Math.max(3, Number(secDoc?.data?.maxLoginAttempts || 5));
      const lockMins = Math.max(1, Number(secDoc?.data?.lockoutMinutes || 15));

      const nextAttempts = (user.failedLoginAttempts || 0) + 1;
      user.failedLoginAttempts = nextAttempts;
      if (nextAttempts >= maxAttempts) {
        user.lockedUntil = new Date(Date.now() + lockMins * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();

      await logActivity({
        channel: 'auth',
        severity: 'warning',
        action: 'auth.login_failed',
        details: `Failed login attempt for ${loginKey}${user.lockedUntil ? ' (account locked)' : ''}`,
        ipAddress: req.ip,
      });
      throw new AppError(401, 'Invalid email or password');
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken(user);
    setAuthCookie(res, token);

    await logActivity({
      channel: 'auth',
      action: 'auth.login',
      details: `${user.role.toUpperCase()} logged in (${user.email})`,
      userId: String(user._id),
      userName: user.fullName,
      userEmail: user.email,
      ipAddress: req.ip,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Signed in successfully',
      data: {
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          roles: user.roles,
          permissions: ROLE_PERMISSIONS[user.role] || [],
          avatarUrl: user.avatarUrl,
          referralCode: user.referralCode,
        },
      },
    });
  }),
);

// POST /api/v1/auth/send-otp (Production Cryptographic Mobile OTP via configured SMS Gateway)
router.post(
  '/send-otp',
  authLimiter,
  catchAsync(async (req, res) => {
    const { phone } = req.body;
    const cleanPhone = normalizeBdPhone(String(phone || '').trim());
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      throw new AppError(400, 'Please enter a valid 11-digit Bangladeshi mobile number (e.g. 017XXXXXXXX)');
    }

    const smsDoc = await SiteSetting.findOne({ group: 'integrations_sms' }).lean();
    if (!smsDoc?.data?.apiKey || !smsDoc?.data?.baseUrl) {
      throw new AppError(
        503,
        'Mobile OTP login is currently unavailable because the SMS gateway is not configured. Please sign in using Email & Password.',
      );
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashOtp(code);
    const expires = new Date(Date.now() + 5 * 60 * 1000);

    // Send real SMS before committing OTP
    await sendSms(
      cleanPhone,
      `Your Ghorer Bazar verification code is ${code}. Valid for 5 minutes. Never share this code with anyone.`,
      smsDoc.data,
    );

    let user = await User.findOne({ phone: cleanPhone, isDeleted: false });
    if (!user) {
      const randomSecret = crypto.randomBytes(24).toString('hex');
      const hashedPassword = await bcrypt.hash(randomSecret, config.bcrypt_salt_rounds);
      user = await User.create({
        fullName: `Customer ${cleanPhone.slice(-4)}`,
        email: `${cleanPhone}@phone.ghorerbazar.com`,
        phone: cleanPhone,
        password: hashedPassword,
        role: 'customer',
        roles: ['customer'],
        referralCode: `GB${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        otpCode: hashedOtp,
        otpExpiresAt: expires,
        otpAttempts: 0,
      });
    } else {
      user.otpCode = hashedOtp;
      user.otpExpiresAt = expires;
      user.otpAttempts = 0;
      await user.save();
    }

    await logActivity({
      channel: 'auth',
      action: 'auth.otp_sent',
      details: `OTP SMS dispatched to ${cleanPhone}`,
      ipAddress: req.ip,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: `A 6-digit verification code has been sent via SMS to ${cleanPhone}`,
      data: { phone: cleanPhone, expiresInSeconds: 300 },
    });
  }),
);

// POST /api/v1/auth/verify-otp
router.post(
  '/verify-otp',
  authLimiter,
  catchAsync(async (req, res) => {
    const { phone, otp } = req.body;
    const cleanPhone = normalizeBdPhone(String(phone || '').trim());
    const cleanOtp = String(otp || '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      throw new AppError(400, 'Please enter the 6-digit OTP sent to your mobile');
    }

    const user = await User.findOne({ phone: cleanPhone, isDeleted: false }).select(
      '+otpCode +otpExpiresAt +otpAttempts',
    );
    if (!user || !user.otpCode) {
      throw new AppError(401, 'No active OTP found for this number. Please request a new code.');
    }
    if (!user.isActive) {
      throw new AppError(403, 'Your account has been deactivated');
    }
    if (user.otpExpiresAt && user.otpExpiresAt.getTime() < Date.now()) {
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      await user.save();
      throw new AppError(401, 'OTP code expired, please request a new one');
    }
    if ((user.otpAttempts || 0) >= 5) {
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      await user.save();
      throw new AppError(429, 'Too many invalid OTP attempts. Please request a new code.');
    }

    if (user.otpCode !== hashOtp(cleanOtp)) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();
      throw new AppError(401, 'Invalid OTP code');
    }

    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken(user);
    setAuthCookie(res, token);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Mobile login successful',
      data: {
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          roles: user.roles,
          avatarUrl: user.avatarUrl,
          referralCode: user.referralCode,
        },
      },
    });
  }),
);

// POST /api/v1/auth/logout
router.post('/logout', (_req, res) => {
  res.clearCookie('accessToken', { path: '/' });
  sendResponse(res, { statusCode: 200, success: true, message: 'Logged out successfully' });
});

// GET /api/v1/auth/me
router.get(
  '/me',
  verifyAuth,
  catchAsync(async (req, res) => {
    const user = await User.findById(req.user!.id).populate('wishlist', 'title slug price regularPrice image discountBadge stock');
    if (!user || user.isDeleted) {
      throw new AppError(404, 'User not found');
    }
    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        roles: user.roles,
        permissions: ROLE_PERMISSIONS[user.role] || [],
        avatarUrl: user.avatarUrl,
        addresses: user.addresses,
        wishlist: user.wishlist,
        specialDays: user.specialDays,
        referralCode: user.referralCode,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  }),
);

// PATCH /api/v1/auth/profile
router.patch(
  '/profile',
  verifyAuth,
  catchAsync(async (req, res) => {
    const { fullName, email, phone, avatarUrl } = req.body;
    const user = await User.findById(req.user!.id);
    if (!user) throw new AppError(404, 'User not found');

    if (fullName) user.fullName = String(fullName).trim();
    if (email) user.email = String(email).toLowerCase().trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (avatarUrl !== undefined) user.avatarUrl = String(avatarUrl).trim();
    await user.save();

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  }),
);

// PATCH /api/v1/auth/change-password
router.patch(
  '/change-password',
  verifyAuth,
  catchAsync(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      throw new AppError(400, 'Current password and new password (min 6 chars) are required');
    }
    const user = await User.findById(req.user!.id).select('+password');
    if (!user) throw new AppError(404, 'User not found');
    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) throw new AppError(400, 'Current password is incorrect');

    user.password = await bcrypt.hash(newPassword, config.bcrypt_salt_rounds);
    await user.save();

    sendResponse(res, { statusCode: 200, success: true, message: 'Password updated successfully' });
  }),
);

// POST /api/v1/auth/delete-account
router.post(
  '/delete-account',
  verifyAuth,
  catchAsync(async (req, res) => {
    if (req.user!.role === 'admin') {
      throw new AppError(403, 'Primary administrator account cannot be self-deleted');
    }
    await User.findByIdAndUpdate(req.user!.id, { isDeleted: true, isActive: false });
    res.clearCookie('accessToken', { path: '/' });
    sendResponse(res, { statusCode: 200, success: true, message: 'Account deleted successfully' });
  }),
);

export const authRoutes = router;
