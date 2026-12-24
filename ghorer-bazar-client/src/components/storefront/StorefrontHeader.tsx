'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  Heart,
  Home,
  LayoutGrid,
  Menu,
  MessageCircle,
  MoreHorizontal,
  PackageSearch,
  Phone,
  Search,
  Shield,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useCartStore, getCartCount, getCartSubtotal } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';
import CartDrawer from './CartDrawer';
import type { MenuItem, Product } from '@/types';

interface StorefrontHeaderProps {
  logoUrl?: string;
  catnav?: MenuItem[];
  upsells?: Product[];
  phone?: string;
  whatsapp?: string;
  freeDeliveryThreshold?: number;
}

const DEFAULT_CATNAV: MenuItem[] = [
  { _id: '1', location: 'catnav', label: 'Offer Zone', href: '/collections/offer-zone', children: [], sortOrder: 1, isActive: true },
  { _id: '2', location: 'catnav', label: 'Combos', href: '/combos', children: [], sortOrder: 2, isActive: true },
  {
    _id: '3',
    location: 'catnav',
    label: 'Honey',
    href: '/collections/honey-2',
    children: [
      { label: 'Sundarban Honey', href: '/collections/sundarban-honey' },
      { label: 'Black Seed Honey', href: '/collections/black-seed-honey' },
      { label: 'Lychee Flower Honey', href: '/collections/lichu-flower-honey' },
      { label: 'African Organic Honey', href: '/collections/organic-honey-2' },
      { label: 'Sidr Honey', href: '/collections/sidr-honey' },
      { label: 'Honeycomb', href: '/collections/honeycomb' },
      { label: 'Sachet Box', href: '/collections/sachet-box' },
    ],
    sortOrder: 3,
    isActive: true,
  },
  { _id: '4', location: 'catnav', label: 'Oil & Ghee', href: '/collections/oil-ghee', children: [], sortOrder: 4, isActive: true },
  { _id: '5', location: 'catnav', label: 'Gurr', href: '/collections/gurr', children: [], sortOrder: 5, isActive: true },
  {
    _id: '6',
    location: 'catnav',
    label: 'Dates',
    href: '/collections/dates',
    children: [
      { label: 'Safawi/kalmi', href: '/collections/safawikalmi' },
      { label: 'Medjool', href: '/collections/medjool' },
      { label: 'Sukkari', href: '/collections/sukkari' },
      { label: 'Ajwa', href: '/collections/ajwa' },
      { label: 'Mabroom', href: '/collections/mabroom' },
    ],
    sortOrder: 6,
    isActive: true,
  },
  {
    _id: '7',
    location: 'catnav',
    label: 'Spices',
    href: '/collections/spices',
    children: [
      { label: 'Whole Spices', href: '/collections/whole-spices' },
      { label: 'Basic Spices', href: '/collections/basic-spices' },
      { label: 'Mixed Spices', href: '/collections/mixed-spices' },
    ],
    sortOrder: 7,
    isActive: true,
  },
  {
    _id: '8',
    location: 'catnav',
    label: 'Nuts & Seeds',
    href: '/collections/nuts-seeds',
    children: [
      { label: 'Nuts', href: '/collections/nuts-2' },
      { label: 'Seeds', href: '/collections/seeds' },
    ],
    sortOrder: 8,
    isActive: true,
  },
  {
    _id: '9',
    location: 'catnav',
    label: 'Beverage',
    href: '/collections/beverage',
    children: [
      { label: 'Tea', href: '/collections/tea-2' },
      { label: 'Coffee', href: '/collections/coffee' },
    ],
    sortOrder: 9,
    isActive: true,
  },
  { _id: '10', location: 'catnav', label: 'Rice', href: '/collections/rice', children: [], sortOrder: 10, isActive: true },
  {
    _id: '11',
    location: 'catnav',
    label: 'Flours & Lentils',
    href: '/collections/flours-lentils',
    children: [
      { label: 'Flours', href: '/collections/flours-2' },
      { label: 'Lentils', href: '/collections/lentils' },
    ],
    sortOrder: 11,
    isActive: true,
  },
  { _id: '12', location: 'catnav', label: 'Certified', href: '/collections/organic-certified', children: [], sortOrder: 12, isActive: true },
  { _id: '13', location: 'catnav', label: 'Pickle', href: '/collections/pickle', children: [], sortOrder: 13, isActive: true },
  { _id: '14', location: 'catnav', label: 'Flash Sale', href: '/collections/offer-zone', children: [], sortOrder: 14, isActive: true },
];

export default function StorefrontHeader({
  logoUrl = '/media/company_logo_qJaKf1768887846.png',
  catnav,
  upsells = [],
  phone = '+8809642922922',
  whatsapp = '8801321208940',
  freeDeliveryThreshold = 2500,
}: StorefrontHeaderProps) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const openCart = useCartStore((s) => s.openCart);
  const { user, hydrated, fetchMe, logout } = useAuthStore();

  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ products: Product[]; categories: any[] }>({
    products: [],
    categories: [],
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const navItems = catnav && catnav.length > 0 ? catnav : DEFAULT_CATNAV;
  const count = mounted ? getCartCount(items) : 0;
  const subtotal = mounted ? getCartSubtotal(items) : 0;

  useEffect(() => {
    setMounted(true);
    if (!hydrated) void fetchMe();
  }, [hydrated, fetchMe]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults({ products: [], categories: [] });
      return;
    }
    const timer = setTimeout(async () => {
      const res = await clientApi<{ products: Product[]; categories: any[] }>(
        `/products/live-search?q=${encodeURIComponent(trimmed)}`,
      );
      if (res.success && res.data) {
        setSearchResults(res.data);
        setSearchOpen(true);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    setMobileSearchOpen(false);
    router.push(`/search/product?keyword=${encodeURIComponent(query.trim())}`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-xs">
        {/* Main Header Bar */}
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 h-16 sm:h-[74px] flex items-center justify-between gap-3 sm:gap-6">
          {/* Left: Mobile Menu Trigger + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded hover:bg-slate-100 text-[#222831]"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link href="/" className="flex items-center shrink-0">
              <img
                src={logoUrl}
                alt="Ghorer Bazar"
                className="h-9 sm:h-11 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Center: Live Product Search Bar */}
          <div ref={searchRef} className="hidden md:block flex-1 max-w-2xl relative">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => query.trim().length >= 2 && setSearchOpen(true)}
                placeholder="Search for honey, ghee, dates, patali gurr, mustard oil..."
                className="w-full h-11 pl-4 pr-12 rounded-md border border-slate-300 focus:border-[#f48721] focus:ring-2 focus:ring-[#f48721]/20 outline-none text-sm text-[#222831] bg-slate-50/70 focus:bg-white transition-all"
              />
              <button
                type="submit"
                aria-label="Search Products"
                className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center rounded-r-md bg-[#f48721] hover:bg-[#dd7312] text-white transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Live Search Autocomplete Dropdown */}
            {searchOpen && (searchResults.products.length > 0 || searchResults.categories.length > 0) && (
              <div className="absolute left-0 right-0 top-12 bg-white border border-slate-200 rounded-lg shadow-xl z-50 overflow-hidden max-h-[420px] overflow-y-auto">
                {searchResults.categories.length > 0 && (
                  <div className="p-2 border-b border-slate-100 bg-slate-50/70">
                    <p className="text-[11px] font-bold uppercase text-slate-400 px-2 mb-1">
                      Categories
                    </p>
                    <div className="flex flex-wrap gap-1.5 px-2">
                      {searchResults.categories.map((c: any) => (
                        <Link
                          key={c.slug}
                          href={`/collections/${c.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="text-xs font-medium bg-white border border-slate-200 hover:border-[#f48721] hover:text-[#f48721] px-2.5 py-1 rounded-full"
                        >
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                <div className="divide-y divide-slate-100">
                  {searchResults.products.map((p) => (
                    <Link
                      key={p.slug}
                      href={`/products/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 p-2.5 hover:bg-orange-50/60 transition-colors"
                    >
                      <img
                        src={p.image}
                        alt={p.title}
                        className="w-11 h-11 rounded object-cover border border-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-[#222831] truncate">
                          {p.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-bold text-[#f48721]">
                            {formatBDT(p.price)}
                          </span>
                          {p.regularPrice > p.price && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatBDT(p.regularPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="w-full py-2.5 text-center text-xs font-bold text-[#f48721] hover:bg-orange-50 border-t border-slate-100"
                >
                  View all results for &ldquo;{query}&rdquo;
                </button>
              </div>
            )}
          </div>

          {/* Right: Action Links (Track Order, My Account, Wishlist, Cart, More) */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <Link
              href="/track/order"
              className="hidden sm:flex flex-col items-center text-[#222831] hover:text-[#f48721] transition-colors"
            >
              <PackageSearch className="w-5 h-5" />
              <span className="text-[11px] font-medium mt-0.5">Track Order</span>
            </Link>

            <Link
              href={user ? '/home' : '/login'}
              className="hidden sm:flex flex-col items-center text-[#222831] hover:text-[#f48721] transition-colors"
            >
              <User className="w-5 h-5" />
              <span className="text-[11px] font-medium mt-0.5 max-w-[76px] truncate">
                {user ? user.fullName.split(' ')[0] : 'My Account'}
              </span>
            </Link>

            <Link
              href="/my/wishlists"
              className="hidden xl:flex flex-col items-center text-[#222831] hover:text-[#f48721] transition-colors"
            >
              <Heart className="w-5 h-5" />
              <span className="text-[11px] font-medium mt-0.5">Wishlist</span>
            </Link>

            {/* Cart Trigger */}
            <button
              type="button"
              onClick={openCart}
              className="relative flex flex-col items-center text-[#222831] hover:text-[#f48721] transition-colors cursor-pointer"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5" />
                <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f48721] text-white text-[10px] font-bold flex items-center justify-center">
                  {count}
                </span>
              </div>
              <span className="text-[11px] font-medium mt-0.5">Cart</span>
            </button>

            {/* More Dropdown */}
            <div className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                onBlur={() => setTimeout(() => setMoreOpen(false), 180)}
                className="flex flex-col items-center text-[#222831] hover:text-[#f48721] transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5" />
                <span className="text-[11px] font-medium mt-0.5">More</span>
              </button>
              {moreOpen && (
                <div className="absolute right-0 top-12 w-52 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 z-50 text-sm">
                  <Link href="/my/wishlists" className="block px-4 py-2 hover:bg-orange-50 hover:text-[#f48721]">
                    Wishlists
                  </Link>
                  <Link href="/faq" className="block px-4 py-2 hover:bg-orange-50 hover:text-[#f48721]">
                    Faqs
                  </Link>
                  <Link href="/page/about-us" className="block px-4 py-2 hover:bg-orange-50 hover:text-[#f48721]">
                    About Us
                  </Link>
                  <a
                    href={`tel:${phone}`}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-orange-50 hover:text-[#f48721]"
                  >
                    <Phone className="w-4 h-4 text-[#f48721]" />
                    <span>Call Us ({phone})</span>
                  </a>
                  <a
                    href={`https://api.whatsapp.com/send/?phone=${whatsapp}&text=Hello%20GhorerBazar,%20I%20want%20to%20talk%20with%20you.`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-4 py-2 hover:bg-emerald-50 text-emerald-700"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <div className="border-t border-slate-100 my-1" />
                  <Link
                    href="/admin/dashboard"
                    className="flex items-center gap-2 px-4 py-2 hover:bg-slate-100 text-slate-700 font-semibold"
                  >
                    <Shield className="w-4 h-4 text-[#f48721]" />
                    <span>Admin Dashboard</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Category Mega-Menu Bar — Exact Ghorer Bazar #041f1e Strip */}
        <nav className="hidden lg:block bg-[#041f1e] text-white">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 flex items-center justify-between">
            <ul className="flex items-center flex-wrap gap-x-1">
              {navItems.map((item) => {
                const hasKids = item.children && item.children.length > 0;
                const isFlash = item.label.toLowerCase().includes('flash');
                return (
                  <li key={item._id || item.label} className="relative group">
                    <Link
                      href={item.href}
                      className={`flex items-center gap-1 px-2.5 xl:px-3 py-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        isFlash
                          ? 'text-[#f48721] font-bold hover:text-orange-300'
                          : 'text-white/95 hover:text-[#f48721]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {hasKids && <ChevronDown className="w-3.5 h-3.5 opacity-75" />}
                    </Link>

                    {hasKids && (
                      <div className="absolute left-0 top-full min-w-[210px] bg-white text-[#222831] rounded-b-md shadow-xl border border-slate-200 py-1.5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50">
                        {item.children!.map((sub) => (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            className="block px-4 py-2 text-[13px] hover:bg-orange-50 hover:text-[#f48721] transition-colors"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </header>

      {/* Floating Right Sticky Cart Widget (Exact ghorerbazar.com floating pill) */}
      <button
        type="button"
        onClick={openCart}
        className="hidden md:flex fixed right-0 top-1/2 -translate-y-1/2 z-30 flex-col items-center bg-white border border-r-0 border-[#f48721] rounded-l-lg shadow-lg overflow-hidden cursor-pointer hover:scale-105 transition-transform"
      >
        <div className="bg-[#f48721] text-white px-3 py-2 flex flex-col items-center w-full">
          <ShoppingCart className="w-4 h-4 mb-0.5" />
          <span className="text-[11px] font-bold">{count} Items</span>
        </div>
        <div className="px-2.5 py-1.5 text-[11px] font-extrabold text-[#222831]">
          {formatBDT(subtotal)}
        </div>
      </button>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-4 bg-[#041f1e] text-white">
              <div>
                <p className="text-xs text-slate-300">Hello there!</p>
                {user ? (
                  <p className="font-bold text-sm">{user.fullName}</p>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="font-bold text-sm text-[#f48721] underline"
                  >
                    Signin / Register
                  </Link>
                )}
              </div>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {navItems.map((item) => {
                const hasKids = item.children && item.children.length > 0;
                const isExp = expandedCat === item.label;
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between px-4 py-3">
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="text-sm font-semibold text-[#222831]"
                      >
                        {item.label}
                      </Link>
                      {hasKids && (
                        <button
                          type="button"
                          onClick={() => setExpandedCat(isExp ? null : item.label)}
                          className="p-1 text-slate-500"
                        >
                          <ChevronDown className={`w-4 h-4 transition-transform ${isExp ? 'rotate-180' : ''}`} />
                        </button>
                      )}
                    </div>
                    {hasKids && isExp && (
                      <div className="bg-slate-50 pl-6 pr-4 py-1.5 space-y-1.5">
                        {item.children!.map((sub) => (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block py-1 text-xs text-slate-700 hover:text-[#f48721]"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="p-4 space-y-2 bg-slate-50">
                <p className="text-[11px] font-bold uppercase text-slate-400">Quick Links</p>
                <Link href="/my/wishlists" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-slate-700">Wishlists</Link>
                <Link href="/track/order" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-slate-700">Track Order</Link>
                <Link href="/faq" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-slate-700">Faqs</Link>
                <Link href="/page/about-us" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-slate-700">About Us</Link>
                <Link href="/admin/dashboard" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-semibold text-[#f48721]">Admin Dashboard</Link>
                {user && (
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      setMobileMenuOpen(false);
                      router.push('/');
                    }}
                    className="block text-sm text-red-600 font-semibold pt-1"
                  >
                    Logout
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Search Modal */}
      {mobileSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start pt-16 px-4 md:hidden">
          <div className="bg-white w-full rounded-lg p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-sm">Search Products</span>
              <button type="button" onClick={() => setMobileSearchOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search honey, ghee, dates, gurr..."
                className="flex-1 border border-slate-300 rounded px-3 py-2 text-sm outline-none focus:border-[#f48721]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#f48721] text-white text-sm font-semibold"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar — Exact ghorerbazar.com bottom-navigation style-1 */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 grid grid-cols-5 h-14 text-[11px] font-medium text-slate-700">
        <Link href="/" className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]">
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]"
        >
          <LayoutGrid className="w-5 h-5" />
          <span>Menu</span>
        </button>
        <button
          type="button"
          onClick={openCart}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[#f48721] font-bold"
        >
          <ShoppingCart className="w-5 h-5" />
          <span>Cart ({count})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSearchOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]"
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>
        <Link
          href={user ? '/home' : '/login'}
          className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]"
        >
          <User className="w-5 h-5" />
          <span>Account</span>
        </Link>
      </nav>

      {/* Global Slide-over Cart Drawer */}
      <CartDrawer upsells={upsells} freeDeliveryThreshold={freeDeliveryThreshold} />
    </>
  );
}
