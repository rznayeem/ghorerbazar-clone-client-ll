import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getComboBySlugAction, getCombosAction } from '@/actions/storefront';
import ComboDetailClient from '@/components/storefront/ComboDetailClient';

export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams() {
  const { data: combos } = await getCombosAction();
  return (combos || []).map((c) => ({ slug: c.slug }));
}

export default async function ComboDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: combo } = await getComboBySlugAction(slug);
  if (!combo) notFound();

  return (
    <div className="bg-slate-50/50 py-8">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-6 space-y-5">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#f48721]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/combos" className="hover:text-[#f48721]">Combos</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#041f1e]">{combo.title}</span>
        </nav>
        <ComboDetailClient combo={combo} />
      </div>
    </div>
  );
}
