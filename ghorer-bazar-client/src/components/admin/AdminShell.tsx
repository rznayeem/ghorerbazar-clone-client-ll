'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  Ban,
  BarChart3,
  Boxes,
  Database,
  ExternalLink,
  FileCode2,
  FileText,
  FolderTree,
  HelpCircle,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutPanelTop,
  ListTree,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareQuote,
  MonitorSmartphone,
  Package,
  Plug,
  Send,
  Settings,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Ticket,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';

interface AdminShellProps {
  user: { id: string; email: string; name: string; role: string };
  children: React.ReactNode;
}

const SIDEBAR_GROUPS = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Reports', href: '/admin/reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { label: 'Products', href: '/admin/products', icon: Package },
      { label: 'Categories', href: '/admin/categories', icon: FolderTree },
      { label: 'Brands', href: '/admin/brands', icon: Award },
      { label: 'Inventory', href: '/admin/inventory', icon: Boxes },
    ],
  },
  {
    label: 'Sales',
    items: [
      { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
      { label: 'POS', href: '/admin/pos', icon: MonitorSmartphone },
      { label: 'Incomplete Checkouts', href: '/admin/incomplete-checkouts', icon: ShoppingCart },
      { label: 'Customers', href: '/admin/customers', icon: Users },
      { label: 'Fraud Check', href: '/admin/fraud-check', icon: ShieldAlert },
      { label: 'Blocked Customers', href: '/admin/blocked-customers', icon: Ban },
      { label: 'Coupons', href: '/admin/coupons', icon: Ticket },
    ],
  },
  {
    label: 'Content',
    items: [
      { label: 'Homepage', href: '/admin/homepage', icon: Home },
      { label: 'Hero Slider', href: '/admin/hero-slider', icon: ImageIcon },
      { label: 'Hero Badges', href: '/admin/hero-badges', icon: Tag },
      { label: 'Footer & Contact', href: '/admin/footer', icon: LayoutPanelTop },
      { label: 'Reviews', href: '/admin/reviews', icon: MessageSquareQuote },
      { label: 'Menu Manager', href: '/admin/menus', icon: ListTree },
      { label: 'Product Reviews', href: '/admin/product-reviews', icon: Star },
      { label: 'Popup Ads', href: '/admin/popup-ads', icon: Megaphone },
      { label: 'FAQs', href: '/admin/faqs', icon: HelpCircle },
      { label: 'Features', href: '/admin/features', icon: Sparkles },
      { label: 'Pages', href: '/admin/pages', icon: FileText },
      { label: 'Landing Page Builder', href: '/admin/landing-pages', icon: FileCode2 },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Settings', href: '/admin/settings', icon: Settings },
      { label: 'Integrations', href: '/admin/integrations', icon: Plug },
      { label: 'Telegram Notifications', href: '/admin/telegram', icon: Send },
      { label: 'Users & Roles', href: '/admin/users', icon: Users },
      { label: 'Logs', href: '/admin/logs', icon: Activity },
      { label: 'Cache', href: '/admin/cache', icon: Database },
      { label: 'My Profile', href: '/admin/profile', icon: UserCircle },
    ],
  },
];

export default function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out of Admin');
    router.push('/admin/login');
  };

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#e7eaf0] shrink-0">
        <Link href="/admin/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
          <img
            src="/media/company_logo_qJaKf1768887846.png"
            alt="Ghorer Bazar"
            className="h-8 w-auto object-contain"
          />
          <span className="text-[11px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#fff4ea] text-[#f48721]">
            Admin
          </span>
        </Link>
        {onNavigate && (
          <button type="button" onClick={onNavigate} className="lg:hidden p-1 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== '/admin/dashboard' && pathname.startsWith(item.href + '/'));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#fff4ea] text-[#f48721] font-bold'
                          : 'text-[#334155] hover:bg-slate-100/80 hover:text-[#0f172a]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#f48721]' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-[#e7eaf0] space-y-1 shrink-0">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white text-xs font-bold transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>View store</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-[#0f172a] flex">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 sticky top-0 h-screen bg-white border-r border-[#e7eaf0] no-print">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full shadow-2xl">
            {renderNavContent(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#e7eaf0] px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-700"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="font-bold text-[#0f172a]">Ghorer Bazar Admin</span>
              <span>·</span>
              <span className="capitalize">{pathname.replace('/admin/', '').replace(/-/g, ' ')}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/admin/pos"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fff4ea] text-[#f48721] hover:bg-[#f48721] hover:text-white text-xs font-bold transition-colors"
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              <span>POS Terminal</span>
            </Link>
            <Link
              href="/admin/fraud-check"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e7eaf0] hover:border-[#f48721] text-xs font-semibold text-slate-700"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#f48721]" />
              <span>Fraud Check</span>
            </Link>
            <Link
              href="/admin/profile"
              className="flex items-center gap-2 pl-2 border-l border-slate-200"
            >
              <div className="w-8 h-8 rounded-full bg-[#041f1e] text-white text-xs font-bold flex items-center justify-center">
                {user.name?.charAt(0).toUpperCase() || 'A'}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-[#0f172a] leading-tight">{user.name}</p>
                <p className="text-[10px] text-[#64748b] uppercase">{user.role}</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Main Body */}
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-8">{children}</main>

        <footer className="px-6 py-3 text-xs text-[#64748b] border-t border-[#e7eaf0] bg-white no-print">
          Ghorer Bazar Commerce Engine · Admin Console v2.0
        </footer>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#e7eaf0] grid grid-cols-5 h-14 text-[10px] font-semibold text-slate-600 no-print">
        <Link href="/admin/dashboard" className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]">
          <LayoutDashboard className="w-4 h-4" />
          <span>Home</span>
        </Link>
        <Link href="/admin/orders" className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]">
          <ShoppingBag className="w-4 h-4" />
          <span>Orders</span>
        </Link>
        <Link href="/admin/pos" className="flex flex-col items-center justify-center gap-0.5 text-[#f48721] font-bold">
          <MonitorSmartphone className="w-4 h-4" />
          <span>POS</span>
        </Link>
        <Link href="/admin/products" className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]">
          <Package className="w-4 h-4" />
          <span>Products</span>
        </Link>
        <button type="button" onClick={() => setDrawerOpen(true)} className="flex flex-col items-center justify-center gap-0.5 hover:text-[#f48721]">
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
