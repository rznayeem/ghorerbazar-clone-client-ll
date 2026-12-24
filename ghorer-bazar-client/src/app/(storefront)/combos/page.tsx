import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getCombosAction } from '@/actions/storefront';
import { formatBDT } from '@/lib/bdDistricts';

export const revalidate = 120;

export const metadata = {
  title: 'Exclusive Combo Deals',
  description: 'Save up to 15% on curated Ghorer Bazar organic food combo packs.',
};

export default async function CombosPage() {
  const { data: combos = [] } = await getCombosAction();

  return (
    <div className="bg-slate-50/60 py-8 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
          <Link href="/" className="hover:text-[#f48721]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#041f1e]">Exclusive Combo Deals</span>
        </nav>

        <div className="bg-[#041f1e] text-white rounded-2xl p-6 sm:p-8 mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#f48721]">Combo Offer</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Exclusive Combo Deals</h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Curated family bundles of pure honey, Chuadanga patali gurr, and gawa ghee with extra savings.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {(combos || []).map((c) => (
            <Link
              key={c._id}
              href={`/combo/${c.slug}`}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-[#f48721]/50 transition-all flex flex-col justify-between"
            >
              <div className="relative aspect-square bg-slate-100 overflow-hidden">
                {c.saveBadge && (
                  <span className="absolute top-2.5 left-2.5 z-10 bg-[#34be82] text-white text-xs font-bold px-2.5 py-0.5 rounded">
                    {c.saveBadge}
                  </span>
                )}
                <span className="absolute top-2.5 right-2.5 z-10 bg-[#f48721] text-white text-xs font-bold px-2.5 py-0.5 rounded">
                  Combo Offer
                </span>
                <img
                  src={c.image}
                  alt={c.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-4 flex flex-col flex-1 justify-between">
                <h2 className="text-sm font-bold text-[#041f1e] group-hover:text-[#f48721] mb-2">
                  {c.title}
                </h2>
                <div>
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-lg font-extrabold text-[#f48721]">
                      {formatBDT(c.price, true)}
                    </span>
                    {c.originalPrice > c.price && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatBDT(c.originalPrice, true)}
                      </span>
                    )}
                  </div>
                  <span className="block w-full text-center py-2 rounded-lg bg-[#041f1e] group-hover:bg-[#f48721] text-white text-xs font-bold transition-colors">
                    View Details
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
