'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import type { PopupAd } from '@/types';

export default function PopupAdModal({ popups = [] }: { popups?: PopupAd[] }) {
  const [active, setActive] = useState<PopupAd | null>(null);

  useEffect(() => {
    const candidate = popups.find((p) => p.isActive);
    if (!candidate) return;

    const storageKey = `gb_popup_${candidate._id}`;
    if (candidate.frequency === 'once_per_session' && sessionStorage.getItem(storageKey)) return;
    if (candidate.frequency === 'once_per_day') {
      const last = localStorage.getItem(storageKey);
      if (last && Date.now() - Number(last) < 24 * 60 * 60 * 1000) return;
    }

    const delayTimer = setTimeout(() => {
      setActive(candidate);
      sessionStorage.setItem(storageKey, String(Date.now()));
      localStorage.setItem(storageKey, String(Date.now()));
    }, (candidate.delaySeconds || 3) * 1000);

    return () => clearTimeout(delayTimer);
  }, [popups]);

  useEffect(() => {
    if (!active || !active.autoCloseSeconds) return;
    const t = setTimeout(() => setActive(null), active.autoCloseSeconds * 1000);
    return () => clearTimeout(t);
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="relative bg-white rounded-xl max-w-md w-full overflow-hidden shadow-2xl">
        <button
          type="button"
          onClick={() => setActive(null)}
          aria-label="Close popup"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black"
        >
          <X className="w-4 h-4" />
        </button>
        {active.imageUrl && (
          <img src={active.imageUrl} alt={active.title} className="w-full h-52 object-cover" />
        )}
        <div className="p-5 text-center space-y-3">
          <h3 className="text-lg font-bold text-[#041f1e]">{active.title}</h3>
          {active.body && <p className="text-sm text-slate-600">{active.body}</p>}
          {active.buttonText && (
            <Link
              href={active.buttonLink || '/collections/offer-zone'}
              onClick={() => setActive(null)}
              className="inline-block px-6 py-2.5 rounded-md bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm"
            >
              {active.buttonText}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
