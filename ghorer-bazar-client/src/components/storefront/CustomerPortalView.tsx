'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CalendarHeart,
  CreditCard,
  Gift,
  Heart,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  Share2,
  Star,
  Trash2,
  UserCheck,
  UserCog,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';
import { clientApi } from '@/lib/api';
import { BD_DISTRICTS, formatBDT } from '@/lib/bdDistricts';
import ProductCard from './ProductCard';

export type CustomerSection =
  | 'dashboard'
  | 'orders'
  | 'cancelled'
  | 'wishlists'
  | 'coupons'
  | 'referral'
  | 'address'
  | 'payments'
  | 'reviews'
  | 'tickets'
  | 'profile'
  | 'special-day'
  | 'change-password'
  | 'become-agent'
  | 'delete-account';

const NAV_ITEMS: { key: CustomerSection; label: string; href: string; icon: any }[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/home', icon: LayoutDashboard },
  { key: 'orders', label: 'All orders', href: '/my/orders', icon: Package },
  { key: 'cancelled', label: 'Cancelled Orders', href: '/my/cancelled/orders', icon: XCircle },
  { key: 'wishlists', label: "Wishlist's", href: '/my/wishlists', icon: Heart },
  { key: 'coupons', label: 'Promo/ Coupon', href: '/promo/coupons', icon: Gift },
  { key: 'referral', label: 'Referral', href: '/my/referral', icon: Share2 },
  { key: 'address', label: 'Address', href: '/user/address', icon: MapPin },
  { key: 'payments', label: 'Payments', href: '/my/payments', icon: CreditCard },
  { key: 'reviews', label: 'Product reviews', href: '/my/product/reviews', icon: Star },
  { key: 'tickets', label: 'Support tickets', href: '/support/tickets', icon: LifeBuoy },
  { key: 'profile', label: 'Manage profile', href: '/manage/profile', icon: UserCog },
  { key: 'special-day', label: 'Manage Special Day', href: '/special-day', icon: CalendarHeart },
  { key: 'change-password', label: 'Change Password', href: '/change/password', icon: KeyRound },
  { key: 'become-agent', label: 'Become Agent', href: '/my/become-agent', icon: UserCheck },
  { key: 'delete-account', label: 'Delete Account', href: '/delete-account-form', icon: Trash2 },
];

export default function CustomerPortalView({ section }: { section: CustomerSection }) {
  const router = useRouter();
  const { user, fetchMe, logout } = useAuthStore();

  const [orders, setOrders] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [addrForm, setAddrForm] = useState({ label: 'Home', name: '', phone: '', address: '', district: 'Dhaka', thana: '' });
  const [dayForm, setDayForm] = useState({ title: '', date: '', relation: '', note: '' });
  const [ticketForm, setTicketForm] = useState({ subject: '', orderId: '', message: '' });
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '', email: '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [agentForm, setAgentForm] = useState({ fullName: '', phone: '', email: '', district: 'Dhaka', businessName: '', experience: '' });

  const loadAll = async () => {
    setLoading(true);
    const me = await fetchMe();
    if (me) {
      setProfileForm({ fullName: me.fullName || '', phone: me.phone || '', email: me.email || '' });
      setAddrForm((f) => ({ ...f, name: me.fullName || '', phone: me.phone || '' }));
      setAgentForm((f) => ({ ...f, fullName: me.fullName || '', phone: me.phone || '', email: me.email || '' }));
    }
    const [oRes, cRes, rRes, tRes] = await Promise.all([
      clientApi<any[]>('/orders/my'),
      clientApi<any[]>('/coupons/public'),
      clientApi<any[]>('/reviews/my'),
      clientApi<any[]>('/users/me/tickets'),
    ]);
    if (oRes.success) setOrders(oRes.data || []);
    if (cRes.success) setCoupons(cRes.data || []);
    if (rRes.success) setReviews(rRes.data || []);
    if (tRes.success) setTickets(tRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
  }, [section]);

  const displayedOrders =
    section === 'cancelled'
      ? orders.filter((o) => o.status === 'CANCELLED' || o.status === 'RETURNED')
      : orders;

  return (
    <div className="bg-slate-50/70 py-6 sm:py-10 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Account Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <div className="p-4 bg-[#041f1e] text-white">
              <p className="text-xs text-slate-300">Welcome back,</p>
              <p className="font-bold text-base truncate">{user?.fullName || 'Customer'}</p>
              <p className="text-xs text-orange-300 truncate">{user?.email}</p>
            </div>
            <nav className="p-2 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#fff4ea] text-[#f48721] font-bold'
                        : item.key === 'delete-account'
                          ? 'text-red-600 hover:bg-red-50'
                          : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  toast.success('Logged out');
                  router.push('/');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 mt-1 border-t border-slate-100"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </nav>
          </aside>

          {/* Right Main Content */}
          <div className="lg:col-span-9 bg-white border border-slate-200 rounded-xl p-5 sm:p-7 shadow-2xs min-h-[420px]">
            {loading ? (
              <div className="py-16 text-center text-sm text-slate-500">Loading your account...</div>
            ) : section === 'dashboard' ? (
              <div className="space-y-6">
                <h1 className="text-xl font-extrabold text-[#041f1e]">Account Dashboard</h1>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-orange-50 border border-orange-100">
                    <p className="text-xs text-slate-600">Total Orders</p>
                    <p className="text-2xl font-extrabold text-[#f48721] mt-1">{orders.length}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                    <p className="text-xs text-slate-600">Wishlist Items</p>
                    <p className="text-2xl font-extrabold text-emerald-700 mt-1">{user?.wishlist?.length || 0}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                    <p className="text-xs text-slate-600">Saved Addresses</p>
                    <p className="text-2xl font-extrabold text-blue-700 mt-1">{user?.addresses?.length || 0}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                    <p className="text-xs text-slate-600">Active Coupons</p>
                    <p className="text-2xl font-extrabold text-purple-700 mt-1">{coupons.length}</p>
                  </div>
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#041f1e] mb-3">Recent Orders</h2>
                  {orders.length === 0 ? (
                    <p className="text-sm text-slate-500">You haven&apos;t placed any orders yet.</p>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                          <tr>
                            <th className="px-4 py-3">Order</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Total</th>
                            <th className="px-4 py-3">Track</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {orders.slice(0, 5).map((o) => (
                            <tr key={o._id}>
                              <td className="px-4 py-3 font-bold text-[#041f1e]">{o.orderId}</td>
                              <td className="px-4 py-3 text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                              <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-[#f48721]">{o.status}</span></td>
                              <td className="px-4 py-3 font-bold">{formatBDT(o.financials?.total)}</td>
                              <td className="px-4 py-3"><Link href={`/track/order?id=${o.orderId}`} className="text-xs font-bold text-[#f48721] hover:underline">Track →</Link></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : section === 'orders' || section === 'cancelled' ? (
              <div className="space-y-4">
                <h1 className="text-xl font-extrabold text-[#041f1e]">
                  {section === 'cancelled' ? 'Cancelled Orders' : 'All Orders'}
                </h1>
                {displayedOrders.length === 0 ? (
                  <p className="text-sm text-slate-500">No orders found in this section.</p>
                ) : (
                  <div className="space-y-3">
                    {displayedOrders.map((o) => (
                      <div key={o._id} className="border border-slate-200 rounded-xl p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-extrabold text-[#041f1e]">{o.orderId}</span>
                            <span className="text-xs text-slate-500 ml-2">{new Date(o.createdAt).toLocaleString()}</span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-[#f48721]">{o.status}</span>
                        </div>
                        <div className="text-xs text-slate-600">
                          {(o.items || []).map((i: any) => `${i.title} × ${i.quantity}`).join(', ')}
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm">
                          <span>Payment: <strong>{o.payment?.method} ({o.payment?.status})</strong></span>
                          <div className="flex items-center gap-4">
                            <strong className="text-[#f48721]">{formatBDT(o.financials?.total, true)}</strong>
                            <Link href={`/track/order?id=${o.orderId}`} className="text-xs font-bold text-[#041f1e] underline">Track</Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : section === 'wishlists' ? (
              <div className="space-y-4">
                <h1 className="text-xl font-extrabold text-[#041f1e]">My Wishlists</h1>
                {!user?.wishlist?.length ? (
                  <p className="text-sm text-slate-500">Your wishlist is empty. Tap the heart icon on any product to save it here.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {user.wishlist.map((p: any) => (
                      <ProductCard key={p._id} product={p} />
                    ))}
                  </div>
                )}
              </div>
            ) : section === 'coupons' ? (
              <div className="space-y-4">
                <h1 className="text-xl font-extrabold text-[#041f1e]">Promo / Coupons</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {coupons.map((c) => (
                    <div key={c._id} className="border-2 border-dashed border-[#f48721] bg-orange-50/50 rounded-xl p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-extrabold text-[#041f1e] tracking-wider">{c.code}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{c.description || `Min order ৳${c.minOrderAmount}`}</p>
                        <p className="text-xs font-bold text-[#f48721] mt-1">
                          {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `৳${c.discountValue} OFF`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(c.code);
                          toast.success(`Copied ${c.code}`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#041f1e] text-white text-xs font-bold"
                      >
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : section === 'referral' ? (
              <div className="space-y-4">
                <h1 className="text-xl font-extrabold text-[#041f1e]">Referral Program</h1>
                <p className="text-sm text-slate-600">Share your Ghorer Bazar referral code with friends and earn rewards on their first organic order.</p>
                <div className="p-5 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500">Your Referral Code</p>
                    <p className="text-2xl font-extrabold text-[#f48721] tracking-widest mt-1">{user?.referralCode || 'GBUSER01'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(user?.referralCode || 'GBUSER01');
                      toast.success('Referral code copied!');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold"
                  >
                    Copy Code
                  </button>
                </div>
              </div>
            ) : section === 'address' ? (
              <div className="space-y-6">
                <h1 className="text-xl font-extrabold text-[#041f1e]">Saved Addresses</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(user?.addresses || []).map((a: any) => (
                    <div key={a._id} className="border border-slate-200 rounded-xl p-4 flex justify-between items-start text-xs space-y-1">
                      <div>
                        <p className="font-bold text-sm text-[#041f1e]">{a.label} — {a.name}</p>
                        <p className="text-slate-600">{a.phone}</p>
                        <p className="text-slate-600">{a.address}, {a.district}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await clientApi(`/users/me/addresses/${a._id}`, { method: 'DELETE' });
                          toast.success('Address removed');
                          await loadAll();
                        }}
                        className="text-red-500 hover:underline font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await clientApi('/users/me/addresses', { method: 'POST', body: JSON.stringify(addrForm) });
                    if (res.success) {
                      toast.success('Address added');
                      setAddrForm((f) => ({ ...f, address: '' }));
                      await loadAll();
                    }
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <input required value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} placeholder="Label (Home / Office)" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <input required value={addrForm.name} onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })} placeholder="Recipient Name" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <input required value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} placeholder="Phone" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <select value={addrForm.district} onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })} className="border border-slate-300 rounded px-3 py-2 text-sm bg-white">
                    {BD_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input required value={addrForm.address} onChange={(e) => setAddrForm({ ...addrForm, address: e.target.value })} placeholder="Full Street Address" className="sm:col-span-2 border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <button type="submit" className="sm:col-span-2 py-2.5 rounded-lg bg-[#f48721] text-white font-bold text-sm">Save Address</button>
                </form>
              </div>
            ) : section === 'payments' ? (
              <div className="space-y-4">
                <h1 className="text-xl font-extrabold text-[#041f1e]">Payment History</h1>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Method</th>
                        <th className="px-4 py-3">Paid</th>
                        <th className="px-4 py-3">Due</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.map((o) => (
                        <tr key={o._id}>
                          <td className="px-4 py-3 font-bold">{o.orderId}</td>
                          <td className="px-4 py-3">{o.payment?.method}</td>
                          <td className="px-4 py-3 text-emerald-600 font-semibold">{formatBDT(o.financials?.paidAmount)}</td>
                          <td className="px-4 py-3 text-slate-600">{formatBDT(o.financials?.dueAmount)}</td>
                          <td className="px-4 py-3"><span className="text-xs font-bold">{o.payment?.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : section === 'reviews' ? (
              <div className="space-y-4">
                <h1 className="text-xl font-extrabold text-[#041f1e]">My Product Reviews</h1>
                {reviews.length === 0 ? (
                  <p className="text-sm text-slate-500">You haven&apos;t reviewed any products yet.</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r._id} className="border border-slate-200 rounded-xl p-4 space-y-1">
                      <p className="font-bold text-sm text-[#041f1e]">{r.productTitle} — {r.rating} ★</p>
                      <p className="text-sm text-slate-600">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            ) : section === 'tickets' ? (
              <div className="space-y-6">
                <h1 className="text-xl font-extrabold text-[#041f1e]">Support Tickets</h1>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await clientApi('/users/me/tickets', { method: 'POST', body: JSON.stringify(ticketForm) });
                    if (res.success) {
                      toast.success('Support ticket opened');
                      setTicketForm({ subject: '', orderId: '', message: '' });
                      await loadAll();
                    }
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Subject *" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                    <input value={ticketForm.orderId} onChange={(e) => setTicketForm({ ...ticketForm, orderId: e.target.value })} placeholder="Related Order ID (optional)" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  </div>
                  <textarea required rows={3} value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} placeholder="Describe your issue..." className="w-full border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <button type="submit" className="px-5 py-2 rounded-lg bg-[#f48721] text-white font-bold text-xs">Open Ticket</button>
                </form>
                <div className="space-y-2">
                  {tickets.map((t) => (
                    <div key={t._id} className="border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm text-[#041f1e]">{t.ticketNumber}: {t.subject}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{t.message}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 uppercase">{t.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : section === 'profile' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await clientApi('/auth/profile', { method: 'PATCH', body: JSON.stringify(profileForm) });
                  if (res.success) {
                    toast.success('Profile updated');
                    await fetchMe();
                  } else toast.error(res.message);
                }}
                className="space-y-4 max-w-lg"
              >
                <h1 className="text-xl font-extrabold text-[#041f1e]">Manage Profile</h1>
                <input required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} placeholder="Full Name" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <input required type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} placeholder="Email" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Phone" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#f48721] text-white font-bold text-sm">Save Changes</button>
              </form>
            ) : section === 'special-day' ? (
              <div className="space-y-6">
                <h1 className="text-xl font-extrabold text-[#041f1e]">Manage Special Day</h1>
                <p className="text-xs text-slate-500">Save birthdays &amp; anniversaries to get timely reminders and special organic gift offers.</p>
                <div className="space-y-2">
                  {(user?.specialDays || []).map((d: any) => (
                    <div key={d._id} className="border border-slate-200 rounded-xl p-4 flex items-center justify-between text-sm">
                      <div>
                        <p className="font-bold text-[#041f1e]">{d.title} ({d.date})</p>
                        <p className="text-xs text-slate-500">{d.relation} {d.note ? `· ${d.note}` : ''}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await clientApi(`/users/me/special-days/${d._id}`, { method: 'DELETE' });
                          toast.success('Removed');
                          await loadAll();
                        }}
                        className="text-xs font-bold text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await clientApi('/users/me/special-days', { method: 'POST', body: JSON.stringify(dayForm) });
                    if (res.success) {
                      toast.success('Special day saved');
                      setDayForm({ title: '', date: '', relation: '', note: '' });
                      await loadAll();
                    }
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <input required value={dayForm.title} onChange={(e) => setDayForm({ ...dayForm, title: e.target.value })} placeholder="Event Title (e.g. Mom's Birthday)" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <input required type="date" value={dayForm.date} onChange={(e) => setDayForm({ ...dayForm, date: e.target.value })} className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <input value={dayForm.relation} onChange={(e) => setDayForm({ ...dayForm, relation: e.target.value })} placeholder="Relation" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <input value={dayForm.note} onChange={(e) => setDayForm({ ...dayForm, note: e.target.value })} placeholder="Gift Note" className="border border-slate-300 rounded px-3 py-2 text-sm bg-white" />
                  <button type="submit" className="sm:col-span-2 py-2.5 rounded-lg bg-[#f48721] text-white font-bold text-sm">Add Special Day</button>
                </form>
              </div>
            ) : section === 'change-password' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (pwdForm.newPassword !== pwdForm.confirm) {
                    toast.error('Passwords do not match');
                    return;
                  }
                  const res = await clientApi('/auth/change-password', {
                    method: 'PATCH',
                    body: JSON.stringify({ currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword }),
                  });
                  if (res.success) {
                    toast.success('Password updated!');
                    setPwdForm({ currentPassword: '', newPassword: '', confirm: '' });
                  } else toast.error(res.message);
                }}
                className="space-y-4 max-w-md"
              >
                <h1 className="text-xl font-extrabold text-[#041f1e]">Change Password</h1>
                <input required type="password" value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} placeholder="Current Password" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <input required type="password" minLength={6} value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} placeholder="New Password" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <input required type="password" minLength={6} value={pwdForm.confirm} onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })} placeholder="Confirm New Password" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#f48721] text-white font-bold text-sm">Update Password</button>
              </form>
            ) : section === 'become-agent' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await clientApi('/users/me/agent-application', { method: 'POST', body: JSON.stringify(agentForm) });
                  if (res.success) toast.success('Agent application submitted! Our team will contact you.');
                  else toast.error(res.message);
                }}
                className="space-y-4 max-w-lg"
              >
                <h1 className="text-xl font-extrabold text-[#041f1e]">Become a Ghorer Bazar Agent</h1>
                <p className="text-xs text-slate-600">Partner with Bangladesh&apos;s leading organic food brand as an authorized regional reseller/agent.</p>
                <input required value={agentForm.fullName} onChange={(e) => setAgentForm({ ...agentForm, fullName: e.target.value })} placeholder="Full Name *" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <input required value={agentForm.phone} onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value })} placeholder="Phone *" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <select value={agentForm.district} onChange={(e) => setAgentForm({ ...agentForm, district: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white">
                  {BD_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <input value={agentForm.businessName} onChange={(e) => setAgentForm({ ...agentForm, businessName: e.target.value })} placeholder="Shop / Business Name" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <textarea rows={3} value={agentForm.experience} onChange={(e) => setAgentForm({ ...agentForm, experience: e.target.value })} placeholder="Tell us about your distribution/sales experience" className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm" />
                <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#f48721] text-white font-bold text-sm">Submit Application</button>
              </form>
            ) : (
              <div className="space-y-4 max-w-lg">
                <h1 className="text-xl font-extrabold text-red-600">Delete Account</h1>
                <p className="text-sm text-slate-600">
                  Deleting your account permanently deactivates your Ghorer Bazar profile and saved preferences.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await clientApi('/auth/delete-account', { method: 'POST' });
                    if (res.success) {
                      toast.success('Account deleted');
                      await logout();
                      router.push('/');
                    } else toast.error(res.message);
                  }}
                  className="px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-sm"
                >
                  Confirm Delete Account
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
