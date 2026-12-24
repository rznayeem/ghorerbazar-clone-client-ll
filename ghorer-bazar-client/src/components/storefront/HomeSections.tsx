'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Package,
  Quote,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import ProductCard from './ProductCard';
import { formatBDT } from '@/lib/bdDistricts';
import type { StorefrontHomeData } from '@/types';

function BadgeIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'truck':
      return <Truck className="w-5 h-5 text-[#f48721]" />;
    case 'banknote':
      return <Banknote className="w-5 h-5 text-[#f48721]" />;
    case 'rotate-ccw':
      return <RotateCcw className="w-5 h-5 text-[#f48721]" />;
    case 'package':
      return <Package className="w-5 h-5 text-[#f48721]" />;
    default:
      return <ShieldCheck className="w-5 h-5 text-[#f48721]" />;
  }
}

export default function HomeSections({ data }: { data: StorefrontHomeData }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const slides = data.heroSlides || [];
  const heroOptions = data.settings?.hero_options || {};
  const autoplay = heroOptions.autoplay !== false;
  const delay = Number(heroOptions.autoplayDelay || 8000);

  useEffect(() => {
    if (!autoplay || slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, delay);
    return () => clearInterval(timer);
  }, [autoplay, delay, slides.length]);

  const activeSections = data.sections || [];

  return (
    <div className="bg-white">
      {activeSections.map((sec) => {
        // 1. HERO SECTION (Exact ghorerbazar.com col-lg-8 slider + col-lg-4 right banner)
        if (sec.type === 'hero') {
          const sideBanners = sec.config?.sideBanners || [];
          const currentSlide = slides[slideIdx] || slides[0];
          return (
            <section key={sec._id} className="pt-4 pb-6 bg-slate-50/70 border-b border-slate-100">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  {/* Main Hero Slider (col-lg-8) */}
                  <div className="lg:col-span-8 relative rounded-xl overflow-hidden bg-slate-200 aspect-[16/9] lg:aspect-[1000/430] shadow-xs group">
                    {heroOptions.videoType && heroOptions.videoType !== 'none' && heroOptions.videoUrl ? (
                      <video
                        src={heroOptions.videoUrl}
                        poster={heroOptions.videoPoster || undefined}
                        autoPlay={heroOptions.videoAutoplay !== false}
                        loop={heroOptions.videoLoop !== false}
                        muted={heroOptions.videoSound !== 'unmuted'}
                        playsInline
                        controls
                        className="w-full h-full object-cover"
                      />
                    ) : currentSlide ? (
                      <Link href={currentSlide.buttonLink || '/collections/offer-zone'} className="block w-full h-full">
                        <img
                          src={currentSlide.desktopImage}
                          alt={currentSlide.title || 'Ghorer Bazar Banner'}
                          className="hidden sm:block w-full h-full object-cover transition-opacity duration-500"
                        />
                        <img
                          src={currentSlide.mobileImage || currentSlide.desktopImage}
                          alt={currentSlide.title || 'Ghorer Bazar Banner'}
                          className="sm:hidden w-full h-full object-cover"
                        />
                      </Link>
                    ) : null}

                    {/* Arrows */}
                    {slides.length > 1 && heroOptions.showArrows !== false && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                          aria-label="Previous slide"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-[#f48721] hover:text-white text-[#222831] flex items-center justify-center shadow transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                          aria-label="Next slide"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-[#f48721] hover:text-white text-[#222831] flex items-center justify-center shadow transition-colors"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}

                    {/* Dots */}
                    {slides.length > 1 && heroOptions.showDots !== false && (
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
                        {slides.map((sl, i) => (
                          <button
                            key={sl._id || i}
                            type="button"
                            onClick={() => setSlideIdx(i)}
                            aria-label={`Go to slide ${i + 1}`}
                            className={`h-2 rounded-full transition-all ${
                              i === slideIdx ? 'w-7 bg-[#f48721]' : 'w-2 bg-white/80 hover:bg-white'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Side Promo Banner (col-lg-4) */}
                  <div className="hidden lg:block lg:col-span-4 rounded-xl overflow-hidden bg-slate-200 shadow-xs">
                    {sideBanners[0] ? (
                      <Link href={sideBanners[0].href || '/collections/gurr'} className="block w-full h-full">
                        <img
                          src={sideBanners[0].image}
                          alt="Featured Collection"
                          className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                        />
                      </Link>
                    ) : (
                      <Link href="/collections/gurr" className="block w-full h-full">
                        <img
                          src="/media/banner_eKD4Z1796835161-1600x1326.jpg"
                          alt="Khejuri Patali Gurr"
                          className="w-full h-full object-cover"
                        />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Hero Trust Badges Strip (Managed by /admin/hero-badges) */}
                {data.heroBadges && data.heroBadges.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {data.heroBadges.map((b) => (
                      <div
                        key={b._id}
                        className="flex items-center justify-center gap-2.5 bg-white border border-slate-200/90 rounded-lg py-2.5 px-4 shadow-2xs"
                      >
                        <BadgeIcon icon={b.icon} />
                        <span className="text-xs sm:text-sm font-bold text-[#041f1e]">{b.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        }

        // 2. FEATURED CATEGORIES (Exact 11 categories)
        if (sec.type === 'categories') {
          return (
            <section key={sec._id} className="py-8 sm:py-10">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg sm:text-2xl font-bold text-[#041f1e]">{sec.title || 'Featured Categories'}</h2>
                  <Link
                    href="/collections/offer-zone"
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#f48721] hover:underline"
                  >
                    <span>Explore All</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-3">
                  {(data.categories || []).map((cat) => (
                    <Link
                      key={cat._id}
                      href={`/collections/${cat.slug}`}
                      className="group flex flex-col items-center text-center p-2.5 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-[#f48721]/50 hover:shadow-sm transition-all"
                    >
                      <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full overflow-hidden bg-white border border-slate-200 p-1 mb-2 group-hover:scale-105 transition-transform">
                        <img
                          src={cat.image || '/media/company_logo_qJaKf1768887846.png'}
                          alt={cat.name}
                          loading="lazy"
                          className="w-full h-full object-cover rounded-full"
                        />
                      </div>
                      <span className="text-[11px] sm:text-xs font-semibold text-[#222831] group-hover:text-[#f48721] line-clamp-2 leading-tight">
                        {cat.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // 3. TOP SELLING PRODUCTS (With both Add To Cart & Buy now)
        if (sec.type === 'top_selling') {
          return (
            <section key={sec._id} className="py-8 sm:py-10 bg-orange-50/40 border-y border-orange-100/70">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-lg sm:text-2xl font-bold text-[#041f1e]">
                      {sec.title || 'Top Selling Products'}
                    </h2>
                  </div>
                  <Link
                    href="/collections/offer-zone"
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#f48721] hover:underline"
                  >
                    <span>View all items</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
                  {(data.topSelling || []).slice(0, 4).map((p) => (
                    <ProductCard key={p._id} product={p} showBuyNow />
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // 4. OUR BRANDS
        if (sec.type === 'brands') {
          return (
            <section key={sec._id} className="py-8 sm:py-10">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg sm:text-2xl font-bold text-[#041f1e]">{sec.title || 'Our Brands'}</h2>
                  <Link
                    href={sec.viewAllHref || '/collections/offer-zone'}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#f48721] hover:underline"
                  >
                    <span>See all</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {(data.brands || []).map((b) => (
                    <Link
                      key={b._id}
                      href={`/collections/offer-zone?brand=${encodeURIComponent(b.slug)}`}
                      className="flex flex-col items-center justify-center p-4 bg-white border border-slate-200 rounded-xl hover:border-[#f48721] hover:shadow-md transition-all h-28"
                    >
                      <img
                        src={b.logo || '/media/company_logo_qJaKf1768887846.png'}
                        alt={b.name}
                        loading="lazy"
                        className="max-h-14 w-auto object-contain"
                      />
                      <span className="text-[11px] font-semibold text-slate-600 mt-2">{b.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // 5. EXCLUSIVE COMBO DEALS (All 10 authentic combos)
        if (sec.type === 'combos') {
          return (
            <section key={sec._id} className="py-8 sm:py-10 bg-[#041f1e] text-white">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#f48721]">
                      Combo Offer
                    </span>
                    <h2 className="text-lg sm:text-2xl font-bold text-white">
                      {sec.title || 'Exclusive Combo Deals'}
                    </h2>
                  </div>
                  <Link
                    href="/combos"
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#f48721] hover:text-orange-300"
                  >
                    <span>View All Combos</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
                  {(data.combos || []).slice(0, 10).map((combo) => (
                    <Link
                      key={combo._id}
                      href={`/combo/${combo.slug}`}
                      className="group bg-white text-[#222831] rounded-lg overflow-hidden border border-white/10 hover:shadow-xl transition-all flex flex-col justify-between"
                    >
                      <div className="relative aspect-square bg-slate-100 overflow-hidden">
                        {combo.saveBadge && (
                          <span className="absolute top-2 left-2 z-10 bg-[#34be82] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                            {combo.saveBadge}
                          </span>
                        )}
                        <span className="absolute top-2 right-2 z-10 bg-[#f48721] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          Combo Offer
                        </span>
                        <img
                          src={combo.image}
                          alt={combo.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-3 flex flex-col flex-1 justify-between">
                        <h3 className="text-xs sm:text-[13px] font-bold text-[#222831] group-hover:text-[#f48721] line-clamp-2 mb-2">
                          {combo.title}
                        </h3>
                        <div>
                          <div className="flex items-baseline gap-2 mb-2.5">
                            <span className="text-sm sm:text-base font-extrabold text-[#f48721]">
                              {formatBDT(combo.price, true)}
                            </span>
                            {combo.originalPrice > combo.price && (
                              <span className="text-[11px] text-slate-400 line-through">
                                {formatBDT(combo.originalPrice, true)}
                              </span>
                            )}
                          </div>
                          <span className="block w-full text-center py-1.5 rounded bg-[#041f1e] group-hover:bg-[#f48721] text-white text-xs font-semibold transition-colors">
                            View Details
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // 6. PROMOTIONAL MID-BANNER GRID
        if (sec.type === 'banner_grid') {
          const banners = sec.config?.banners || [
            { href: '/collections/offer-zone', image: '/media/banner_KQlqd1788006502-4000x1039.jpeg' },
          ];
          return (
            <section key={sec._id} className="py-6">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className={`grid grid-cols-1 ${banners.length > 1 ? 'md:grid-cols-2' : ''} gap-4`}>
                  {banners.map((b: any, i: number) => (
                    <Link
                      key={i}
                      href={b.href || '/collections/offer-zone'}
                      className="block rounded-xl overflow-hidden border border-slate-200 shadow-xs hover:shadow-md transition-shadow"
                    >
                      <img
                        src={b.image}
                        alt={`Promotional Banner ${i + 1}`}
                        loading="lazy"
                        className="w-full h-36 sm:h-48 lg:h-52 object-cover"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // 7. PRODUCT SLIDERS & JUST FOR YOU (All Natural Honey, Premium Dates, Cooking Essentials, Organic Certified, Just For You)
        if (sec.type === 'product_slider' || sec.type === 'just_for_you') {
          const products = sec.products || [];
          const isJustForYou = sec.type === 'just_for_you';
          return (
            <section key={sec._id} className="py-8 sm:py-10 border-b border-slate-100">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg sm:text-2xl font-bold text-[#041f1e]">{sec.title}</h2>
                  <Link
                    href={sec.viewAllHref || `/collections/${sec.collectionSlug || 'offer-zone'}`}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#f48721] hover:underline"
                  >
                    <span>{isJustForYou ? 'View All Products' : 'View all items'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                  {products.slice(0, 10).map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // 8. CUSTOMER TESTIMONIALS (Exact 5 Bengali/English Customer Stories)
        if (sec.type === 'testimonials') {
          return (
            <section key={sec._id} className="py-10 sm:py-14 bg-slate-50">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                <div className="text-center max-w-xl mx-auto mb-8">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#f48721]">
                    Customer Reviews
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#041f1e] mt-1">
                    What Our Regular Customers Say
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(data.testimonials || []).map((t) => (
                    <div
                      key={t._id}
                      className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-0.5 text-[#f48721]">
                            {Array.from({ length: t.rating || 5 }).map((_, i) => (
                              <Star key={i} className="w-4 h-4 fill-current" />
                            ))}
                          </div>
                          <Quote className="w-6 h-6 text-orange-200" />
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed mb-4">{t.quote}</p>
                      </div>
                      <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                        <img
                          src={t.avatar || '/media/company_logo_qJaKf1768887846.png'}
                          alt={t.name}
                          className="w-11 h-11 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-[#041f1e]">{t.name}</h4>
                          <p className="text-xs text-slate-500">{t.role}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Store USP Features Strip */}
                {data.features && data.features.length > 0 && (
                  <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {data.features.map((f) => (
                      <div
                        key={f._id}
                        className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3"
                      >
                        <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                          <BadgeIcon icon={f.icon} />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-[#041f1e]">{f.title}</h4>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{f.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
