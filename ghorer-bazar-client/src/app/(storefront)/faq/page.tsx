import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getFaqsAction } from '@/actions/storefront';

export const revalidate = 300;

export const metadata = {
  title: 'FAQs — Frequently Asked Questions',
  description: 'Answers to common questions about ordering, payment, shipping, and returns at Ghorer Bazar.',
};

export default async function FaqPage() {
  const { data: faqs = [] } = await getFaqsAction();

  return (
    <div className="bg-slate-50/50 py-8 sm:py-12 min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-4 space-y-6">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#f48721]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#041f1e]">FAQs</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xs">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#041f1e] mb-2">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Everything you need to know about ordering safe and organic food from Ghorer Bazar.
          </p>

          <div className="divide-y divide-slate-200">
            {(faqs || []).map((faq) => (
              <details key={faq._id} open className="group py-4">
                <summary className="flex items-center justify-between cursor-pointer list-none font-bold text-sm sm:text-base text-[#041f1e] hover:text-[#f48721]">
                  <span>{faq.question}</span>
                  <span className="text-[#f48721] text-lg font-bold group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
