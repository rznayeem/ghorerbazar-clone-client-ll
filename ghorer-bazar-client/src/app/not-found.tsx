import Link from 'next/link';
import { Home, ShoppingBag, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-orange-50 text-[#f48721] font-extrabold text-3xl mb-5">
          404
        </div>
        <h1 className="text-2xl font-bold text-[#222831] mb-2">Page Not Found</h1>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          Sorry, the page or product you are looking for does not exist or may have been moved.
          Explore our pure &amp; organic food collection from the homepage.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#f48721] hover:bg-[#e07616] text-white font-semibold text-sm transition"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>
          <Link
            href="/collections/all"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#041f1e] hover:bg-[#0a3331] text-white font-semibold text-sm transition"
          >
            <ShoppingBag className="w-4 h-4" />
            Browse Shop
          </Link>
          <Link
            href="/search/product"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition"
          >
            <Search className="w-4 h-4" />
            Search Products
          </Link>
        </div>
      </div>
    </div>
  );
}
