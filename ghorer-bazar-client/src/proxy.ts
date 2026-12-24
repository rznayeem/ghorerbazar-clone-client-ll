import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js 16 Edge Proxy — fast route protection before page rendering.
 * Defense-in-depth layer 1 (paired with Server Component role verification & Express JWT verification).
 */
function hasToken(request: NextRequest): boolean {
  const token = request.cookies.get('accessToken')?.value;
  return Boolean(token && token !== 'undefined' && token !== 'null');
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authed = hasToken(request);

  // Admin routes (except /admin/login)
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    if (!authed) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Customer account routes
  const customerProtected = [
    '/home',
    '/my/',
    '/user/',
    '/support/',
    '/manage/',
    '/special-day',
    '/change/',
    '/delete-account-form',
  ];
  if (customerProtected.some((p) => pathname === p || pathname.startsWith(p))) {
    if (!authed) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/home',
    '/my/:path*',
    '/user/:path*',
    '/support/:path*',
    '/manage/:path*',
    '/special-day',
    '/change/:path*',
    '/delete-account-form',
  ],
};
