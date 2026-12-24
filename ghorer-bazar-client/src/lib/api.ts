/**
 * Enterprise-grade dual-mode API client:
 * - Server Components (SSR / ISR): calls Express directly using INTERNAL_API_URL with Next.js cache tags & revalidate.
 * - Client Components (CSR): calls relative `/api/v1/...` proxied through Next.js rewrites so HTTP-only cookies work seamlessly.
 */

export function getServerApiBase(): string {
  const base =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:5000';
  return `${base.replace(/\/+$/, '')}/api/v1`;
}

export interface ServerFetchOptions {
  tags?: string[];
  revalidate?: number | false;
  noStore?: boolean;
  headers?: Record<string, string>;
}

export async function serverFetch<T = any>(
  endpoint: string,
  opts: ServerFetchOptions = {},
): Promise<{ success: boolean; data: T | null; meta?: any; message?: string }> {
  const url = `${getServerApiBase()}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const init: RequestInit & { next?: { tags?: string[]; revalidate?: number | false } } = {
    headers: {
      Accept: 'application/json',
      ...(opts.headers || {}),
    },
  };

  if (opts.noStore) {
    init.cache = 'no-store';
  } else {
    init.next = {
      tags: opts.tags || [],
      revalidate: opts.revalidate !== undefined ? opts.revalidate : 60,
    };
  }

  try {
    const res = await fetch(url, init);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, data: null, message: json.message || `HTTP ${res.status}` };
    }
    return { success: true, data: json.data ?? null, meta: json.meta, message: json.message };
  } catch (err: any) {
    return { success: false, data: null, message: err?.message || 'Network error' };
  }
}

export async function clientApi<T = any>(
  endpoint: string,
  options: RequestInit = {},
): Promise<{ success: boolean; data?: T; meta?: any; message?: string; status: number }> {
  const url = `/api/v1${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {}),
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });
    const json = await res.json().catch(() => ({}));
    return {
      success: Boolean(res.ok && json.success !== false),
      data: json.data,
      meta: json.meta,
      message: json.message || (!res.ok ? `Request failed (${res.status})` : undefined),
      status: res.status,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Network error',
      status: 0,
    };
  }
}
