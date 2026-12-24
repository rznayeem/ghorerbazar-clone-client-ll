'use server';

import { serverFetch } from '@/lib/api';
import type {
  StorefrontHomeData,
  Product,
  Category,
  Brand,
  Combo,
  CmsPage,
  Faq,
  LandingPage,
} from '@/types';

export async function getStorefrontHomeAction() {
  return serverFetch<StorefrontHomeData>('/cms/storefront-home', {
    tags: ['homepage', 'products', 'categories', 'brands', 'combos', 'menus', 'settings', 'popups'],
    revalidate: 60,
  });
}

export async function getProductsAction(params?: {
  category?: string;
  brand?: string;
  collection?: string;
  searchTerm?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  sort?: string;
  page?: number;
  limit?: number;
  noStore?: boolean;
}) {
  const sp = new URLSearchParams();
  if (params?.category) sp.set('category', params.category);
  if (params?.brand) sp.set('brand', params.brand);
  if (params?.collection) sp.set('collection', params.collection);
  if (params?.searchTerm) sp.set('searchTerm', params.searchTerm);
  if (params?.minPrice !== undefined && params.minPrice !== '') sp.set('minPrice', String(params.minPrice));
  if (params?.maxPrice !== undefined && params.maxPrice !== '') sp.set('maxPrice', String(params.maxPrice));
  if (params?.sort) sp.set('sort', params.sort);
  if (params?.page) sp.set('page', String(params.page));
  sp.set('limit', String(params?.limit || 48));

  const qs = sp.toString() ? `?${sp.toString()}` : '';
  return serverFetch<Product[]>(`/products${qs}`, {
    tags: ['products'],
    revalidate: 60,
    noStore: Boolean(params?.noStore || params?.searchTerm),
  });
}

export async function getProductBySlugAction(slug: string) {
  return serverFetch<Product>(`/products/slug/${encodeURIComponent(slug)}`, {
    tags: ['products', `product-${slug}`],
    revalidate: 60,
  });
}

export async function getRelatedProductsAction(slug: string, limit = 8) {
  return serverFetch<Product[]>(`/products/slug/${encodeURIComponent(slug)}/related?limit=${limit}`, {
    tags: ['products', `product-related-${slug}`],
    revalidate: 60,
  });
}

export async function getProductReviewsAction(slug: string) {
  return serverFetch<any[]>(`/reviews/product/${encodeURIComponent(slug)}`, {
    tags: ['products', `reviews-${slug}`],
    revalidate: 60,
  });
}

export async function getCategoriesAction() {
  return serverFetch<Category[]>('/categories', {
    tags: ['categories'],
    revalidate: 120,
  });
}

export async function getBrandsAction() {
  return serverFetch<Brand[]>('/brands', {
    tags: ['brands'],
    revalidate: 120,
  });
}

export async function getCombosAction() {
  return serverFetch<Combo[]>('/combos', {
    tags: ['combos'],
    revalidate: 120,
  });
}

export async function getComboBySlugAction(slug: string) {
  return serverFetch<Combo>(`/combos/slug/${encodeURIComponent(slug)}`, {
    tags: ['combos', `combo-${slug}`],
    revalidate: 120,
  });
}

export async function getCmsPagesAction() {
  return serverFetch<CmsPage[]>('/cms/pages?status=published', {
    tags: ['pages'],
    revalidate: 300,
  });
}

export async function getCmsPageBySlugAction(slug: string) {
  return serverFetch<CmsPage>(`/cms/pages/slug/${encodeURIComponent(slug)}`, {
    tags: ['pages', `page-${slug}`],
    revalidate: 300,
  });
}

export async function getFaqsAction() {
  return serverFetch<Faq[]>('/cms/faqs?active=true', {
    tags: ['faqs'],
    revalidate: 300,
  });
}

export async function getLandingPagesAction() {
  return serverFetch<LandingPage[]>('/cms/landing-pages?status=published', {
    tags: ['landing-pages'],
    revalidate: 120,
  });
}

export async function getLandingPageBySlugAction(slug: string) {
  return serverFetch<LandingPage>(`/cms/landing-pages/slug/${encodeURIComponent(slug)}`, {
    tags: ['landing-pages', `lp-${slug}`],
    revalidate: 120,
  });
}

export async function getPublicSettingsAction() {
  return serverFetch<Record<string, any>>('/settings/public', {
    tags: ['settings'],
    revalidate: 60,
  });
}
