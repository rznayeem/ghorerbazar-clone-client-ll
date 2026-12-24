import React from 'react';
import HomeSections from '@/components/storefront/HomeSections';
import { getStorefrontHomeAction } from '@/actions/storefront';

// ISR: Revalidate homepage every 60 seconds and immediately on-demand via /api/revalidate
export const revalidate = 60;

export default async function StorefrontHomePage() {
  const { data } = await getStorefrontHomeAction();

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#041f1e] mb-2">Ghorer Bazar</h1>
        <p className="text-sm text-slate-600">
          Storefront backend is starting up. Please refresh in a few seconds.
        </p>
      </div>
    );
  }

  return <HomeSections data={data} />;
}
