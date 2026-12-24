import React from 'react';
import Link from 'next/link';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import ProductCard from '@/components/storefront/ProductCard';
import { getCategoriesAction, getProductsAction } from '@/actions/storefront';

export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams() {
  const { data: categories } = await getCategoriesAction();
  if (!categories) return [];
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  return {
    title: `${title} Collection`,
    description: `Shop pure and organic ${title} from Ghorer Bazar with fast nationwide delivery across Bangladesh.`,
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; minPrice?: string; maxPrice?: string; brand?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [productsRes, categoriesRes] = await Promise.all([
    getProductsAction({
      category: slug,
      brand: sp.brand,
      sort: sp.sort,
      minPrice: sp.minPrice,
      maxPrice: sp.maxPrice,
      limit: 60,
      noStore: Boolean(sp.sort || sp.minPrice || sp.maxPrice || sp.brand),
    }),
    getCategoriesAction(),
  ]);

  const products = productsRes.data || [];
  const categories = categoriesRes.data || [];
  const currentCat = categories.find((c) => c.slug === slug);
  const label =
    currentCat?.name ||
    slug
      .replace(/-2$/, '')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (l) => l.toUpperCase());

  const featuredCategories = categories.filter((c) => c.homeVisible || c.slug === 'offer-zone');

  return (
    <div className="bg-slate-50/50 min-h-[70vh] py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-5">
          <Link href="/" className="hover:text-[#f48721]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#041f1e] font-semibold">{label}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Filter Sidebar */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 font-bold text-sm text-[#041f1e] pb-3 border-b border-slate-100 mb-3">
                <SlidersHorizontal className="w-4 h-4 text-[#f48721]" />
                <span>Categories</span>
              </div>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <Link
                    href="/collections/offer-zone"
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-md ${
                      slug === 'offer-zone'
                        ? 'bg-[#fff4ea] text-[#f48721] font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>Offer Zone</span>
                  </Link>
                </li>
                {featuredCategories
                  .filter((c) => c.slug !== 'offer-zone')
                  .map((c) => (
                    <li key={c._id}>
                      <Link
                        href={`/collections/${c.slug}`}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-md ${
                          slug === c.slug
                            ? 'bg-[#fff4ea] text-[#f48721] font-bold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{c.name}</span>
                        {typeof c.productCount === 'number' && (
                          <span className="text-xs text-slate-400">{c.productCount}</span>
                        )}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>

            {/* Price Range Filter Form */}
            <form
              method="GET"
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <h3 className="font-bold text-sm text-[#041f1e]">Filter by Price (৳)</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  name="minPrice"
                  type="number"
                  defaultValue={sp.minPrice || ''}
                  placeholder="Min ৳"
                  className="border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-[#f48721]"
                />
                <input
                  name="maxPrice"
                  type="number"
                  defaultValue={sp.maxPrice || ''}
                  placeholder="Max ৳"
                  className="border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-[#f48721]"
                />
              </div>
              {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
              <button
                type="submit"
                className="w-full py-2 rounded bg-[#041f1e] hover:bg-[#f48721] text-white text-xs font-bold transition-colors"
              >
                Apply Filter
              </button>
            </form>
          </aside>

          {/* Right Product Grid */}
          <div className="lg:col-span-9">
            <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-[#041f1e]">{label}</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing {products.length} authentic product{products.length === 1 ? '' : 's'}
                </p>
              </div>
              <form method="GET" className="flex items-center gap-2">
                {sp.minPrice && <input type="hidden" name="minPrice" value={sp.minPrice} />}
                {sp.maxPrice && <input type="hidden" name="maxPrice" value={sp.maxPrice} />}
                <label className="text-xs font-semibold text-slate-500">Sort by:</label>
                <select
                  name="sort"
                  defaultValue={sp.sort || 'popular'}
                  className="border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium bg-white outline-none focus:border-[#f48721]"
                >
                  <option value="popular">Popularity</option>
                  <option value="newest">Newest Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-md bg-[#f48721] text-white text-xs font-bold"
                >
                  Go
                </button>
              </form>
            </div>

            {products.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                <p className="text-base font-bold text-slate-700 mb-1">
                  No products matched this collection filter
                </p>
                <p className="text-xs text-slate-500 mb-4">
                  Try browsing our full Offer Zone or clearing price filters.
                </p>
                <Link
                  href="/collections/offer-zone"
                  className="inline-block px-5 py-2.5 rounded bg-[#f48721] text-white text-xs font-bold"
                >
                  Browse All Offers
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
