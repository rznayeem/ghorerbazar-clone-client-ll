import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import AppError from '../errors/AppError.js';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'staff' | 'customer';
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: [
    'dashboard.view',
    'products.view',
    'products.manage',
    'orders.view',
    'orders.manage',
    'orders.delete',
    'coupons.manage',
    'reports.view',
    'settings.manage',
    'integrations.manage',
    'users.manage',
  ],
  manager: [
    'dashboard.view',
    'products.view',
    'products.manage',
    'orders.view',
    'orders.manage',
    'orders.delete',
    'coupons.manage',
    'reports.view',
    'settings.manage',
  ],
  staff: ['dashboard.view', 'products.view', 'orders.view', 'orders.manage'],
  customer: [],
};

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const t = authHeader.slice(7).trim();
    if (t && t !== 'undefined' && t !== 'null') return t;
  }
  const cookieToken = req.cookies?.accessToken || req.cookies?.gb_token;
  if (cookieToken && cookieToken !== 'undefined' && cookieToken !== 'null') {
    return cookieToken;
  }
  return null;
}

export const verifyAuth = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);
  if (!token) {
    return next(new AppError(401, 'Unauthorized: Authentication token required'));
  }
  try {
    const decoded = jwt.verify(token, config.jwt_access_secret) as any;
    const role = (decoded.role || 'customer') as AuthUser['role'];
    req.user = {
      id: decoded.sub || decoded.id,
      email: decoded.email,
      name: decoded.name || '',
      role,
      permissions: decoded.permissions || ROLE_PERMISSIONS[role] || [],
    };
    return next();
  } catch {
    return next(new AppError(401, 'Unauthorized: Invalid or expired token'));
  }
};

export const optionalAuth = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwt_access_secret) as any;
      const role = (decoded.role || 'customer') as AuthUser['role'];
      req.user = {
        id: decoded.sub || decoded.id,
        email: decoded.email,
        name: decoded.name || '',
        role,
        permissions: decoded.permissions || ROLE_PERMISSIONS[role] || [],
      };
    } catch {
      // ignore invalid optional token
    }
  }
  next();
};

export const verifyRole = (...allowedRoles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'Unauthorized'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'Forbidden: Insufficient role permissions'));
    }
    next();
  };
};

export const verifyPermission = (permission: string) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'Unauthorized'));
    if (req.user.role === 'admin' || req.user.permissions.includes(permission)) {
      return next();
    }
    return next(new AppError(403, `Forbidden: Missing permission ${permission}`));
  };
};
