import React from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import ProductCard from '@/components/storefront/ProductCard';
import { getProductsAction } from '@/actions/storefront';

export const dynamic = 'force-dynamic';

export default async function SearchProductPage({
  searchParams,
}: {
  searchParams: Promise<{ keyword?: string; q?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const keyword = (sp.keyword || sp.q || '').trim();
  const { data: products = [] } = await getProductsAction({
    searchTerm: keyword || undefined,
    sort: sp.sort,
    limit: 60,
    noStore: true,
  });

  return (
    <div className="bg-slate-50/50 py-8 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#041f1e]">
              {keyword ? `Search results for "${keyword}"` : 'Search All Products'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Found {products?.length || 0} matching organic food items
            </p>
          </div>
          <form method="GET" className="flex gap-2 w-full sm:w-96">
            <input
              name="keyword"
              defaultValue={keyword}
              placeholder="Search honey, ghee, dates, gurr..."
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#f48721]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#f48721] text-white text-sm font-bold flex items-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </form>
        </div>

        {!products || products.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <p className="text-base font-bold text-slate-700">No products matched &ldquo;{keyword}&rdquo;</p>
            <Link
              href="/collections/offer-zone"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#f48721] text-white text-xs font-bold"
            >
              Browse Popular Offers
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
