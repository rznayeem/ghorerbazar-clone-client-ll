'use server';

import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export interface VerifiedAdminUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'staff' | 'customer';
  permissions: string[];
}

export type AdminAuthCheck =
  | { status: 'authorized'; user: VerifiedAdminUser }
  | { status: 'forbidden'; user: VerifiedAdminUser }
  | { status: 'unauthenticated' };

const ADMIN_ROLES = ['admin', 'manager', 'staff'];

export async function verifyAdminAuth(): Promise<AdminAuthCheck> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;
    if (!token || token === 'undefined' || token === 'null') {
      return { status: 'unauthenticated' };
    }
    const secret =
      process.env.JWT_ACCESS_SECRET ||
      'ghorer-bazar-super-secret-access-key-change-in-production-2026';

    const decoded = jwt.verify(token, secret) as any;
    if (!decoded?.email || !(decoded?.sub || decoded?.id)) {
      return { status: 'unauthenticated' };
    }

    const user: VerifiedAdminUser = {
      id: String(decoded.sub || decoded.id),
      email: String(decoded.email),
      name: String(decoded.name || 'Store Admin'),
      role: decoded.role || 'customer',
      permissions: Array.isArray(decoded.permissions) ? decoded.permissions : [],
    };

    if (!ADMIN_ROLES.includes(user.role)) {
      return { status: 'forbidden', user };
    }
    return { status: 'authorized', user };
  } catch {
    return { status: 'unauthenticated' };
  }
}
