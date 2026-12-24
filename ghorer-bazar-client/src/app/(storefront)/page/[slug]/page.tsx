import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getCmsPageBySlugAction, getCmsPagesAction } from '@/actions/storefront';
import ContactUsForm from '@/components/storefront/ContactUsForm';

export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams() {
  const { data: pages } = await getCmsPagesAction();
  return (pages || []).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: page } = await getCmsPageBySlugAction(slug);
  if (!page) return { title: 'Information' };
  return { title: page.title };
}

export default async function CmsStaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: page } = await getCmsPageBySlugAction(slug);
  if (!page) notFound();

  return (
    <div className="bg-slate-50/50 py-8 sm:py-12 min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-4 space-y-5">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#f48721]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#041f1e]">{page.title}</span>
        </nav>

        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-2xs">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#041f1e] pb-4 border-b border-slate-100 mb-6">
            {page.title}
          </h1>
          <div
            className="gb-prose"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />
          {slug === 'contact-us' && <ContactUsForm />}
        </article>
      </div>
    </div>
  );
}
