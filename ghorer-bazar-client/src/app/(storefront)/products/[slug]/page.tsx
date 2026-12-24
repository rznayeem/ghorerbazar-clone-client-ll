import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import ProductDetailClient from '@/components/storefront/ProductDetailClient';
import ProductCard from '@/components/storefront/ProductCard';
import {
  getProductBySlugAction,
  getProductReviewsAction,
  getProductsAction,
  getRelatedProductsAction,
} from '@/actions/storefront';

export const dynamicParams = true;
export const revalidate = 3600;

export async function generateStaticParams() {
  const { data: products } = await getProductsAction({ limit: 80 });
  if (!products) return [];
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: product } = await getProductBySlugAction(slug);
  if (!product) return { title: 'Product Not Found' };
  return {
    title: product.metaTitle || product.title,
    description:
      product.metaDescription ||
      product.shortDescription ||
      `Buy ${product.title} at ৳${product.price} from Ghorer Bazar.`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [prodRes, relatedRes, reviewsRes] = await Promise.all([
    getProductBySlugAction(slug),
    getRelatedProductsAction(slug, 8),
    getProductReviewsAction(slug),
  ]);

  if (!prodRes.data) notFound();
  const product = prodRes.data;
  const related = relatedRes.data || [];
  const reviews = reviewsRes.data || [];

  return (
    <div className="bg-slate-50/50 py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 space-y-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
          <Link href="/" className="hover:text-[#f48721]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href={`/collections/${product.categorySlug}`} className="hover:text-[#f48721]">
            {product.categoryName || 'Products'}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#041f1e] font-semibold">{product.title}</span>
        </nav>

        <ProductDetailClient product={product} initialReviews={reviews} />

        {related.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-[#041f1e] mb-4">Related Products</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
