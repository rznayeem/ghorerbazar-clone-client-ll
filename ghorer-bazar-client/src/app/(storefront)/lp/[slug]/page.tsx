import React from 'react';
import { notFound } from 'next/navigation';
import { getLandingPageBySlugAction, getLandingPagesAction } from '@/actions/storefront';
import LandingPageView from '@/components/storefront/LandingPageView';

export const dynamicParams = true;
export const revalidate = 120;

export async function generateStaticParams() {
  const { data } = await getLandingPagesAction();
  return (data || []).map((lp) => ({ slug: lp.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: lp } = await getLandingPageBySlugAction(slug);
  if (!lp) return { title: 'Offer Page' };
  return {
    title: lp.metaTitle || lp.title,
    description: lp.metaDescription || lp.shortDescription || lp.title,
  };
}

export default async function StorefrontLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: lp } = await getLandingPageBySlugAction(slug);
  if (!lp) notFound();
  return <LandingPageView lp={lp} />;
}
