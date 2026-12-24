'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronRight,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore, getCartSubtotal } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { clientApi } from '@/lib/api';
import { BD_DISTRICTS, DHAKA_THANAS, formatBDT } from '@/lib/bdDistricts';

export default function CheckoutPage() {
  const { items, sessionKey, updateQuantity, removeItem, clearCart } = useCartStore();
  const { user, fetchMe } = useAuthStore();

  const [shippingCfg, setShippingCfg] = useState({
    insideDhaka: 70,
    outsideDhaka: 130,
    freeThreshold: 2500,
    flatRateEnabled: false,
    flatRate: 80,
  });
  const [paymentCfg, setPaymentCfg] = useState({
    codEnabled: true,
    bkashEnabled: true,
    nagadEnabled: true,
    sslcommerzEnabled: true,
    codMaxAmount: 25000,
    onlineDiscountEnabled: true,
    onlineDiscountPercent: 3,
  });

  // Customer form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [thana, setThana] = useState('');
  const [sameBilling, setSameBilling] = useState(true);
  const [billingAddress, setBillingAddress] = useState('');

  // Payment & Coupon
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'ONLINE' | 'BKASH' | 'NAGAD'>('COD');
  const [paymentPlan, setPaymentPlan] = useState<'COD' | 'PARTIAL_50' | 'PARTIAL_75' | 'FULL_ADVANCE'>('COD');
  const [paymentSenderPhone, setPaymentSenderPhone] = useState('');
  const [paymentTransactionId, setPaymentTransactionId] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [specialNote, setSpecialNote] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<any | null>(null);

  useEffect(() => {
    clientApi<Record<string, any>>('/settings/public').then((res) => {
      if (res.success && res.data) {
        if (res.data.shipping) setShippingCfg((s) => ({ ...s, ...res.data!.shipping }));
        if (res.data.payment) setPaymentCfg((p) => ({ ...p, ...res.data!.payment }));
      }
    });
    if (!user) void fetchMe();
  }, [user, fetchMe]);

  useEffect(() => {
    if (user) {
      if (!name) setName(user.fullName || '');
      if (!email) setEmail(user.email || '');
      if (!phone && user.phone) setPhone(user.phone);
      const defAddr = user.addresses?.find((a: any) => a.isDefault) || user.addresses?.[0];
      if (defAddr && !address) {
        setAddress(defAddr.address || '');
        if (defAddr.district) setDistrict(defAddr.district);
        if (defAddr.thana) setThana(defAddr.thana);
      }
    }
  }, [user]);

  const subtotal = getCartSubtotal(items);
  const rawDelivery = shippingCfg.flatRateEnabled
    ? Number(shippingCfg.flatRate || 80)
    : district.toLowerCase() === 'dhaka'
      ? Number(shippingCfg.insideDhaka ?? 70)
      : Number(shippingCfg.outsideDhaka ?? 130);
  const deliveryCost =
    Number(shippingCfg.freeThreshold || 0) > 0 && subtotal >= Number(shippingCfg.freeThreshold)
      ? 0
      : items.length > 0
        ? rawDelivery
        : 0;

  const couponDiscount = appliedCoupon?.discount || 0;
  const paymentPlanDiscount =
    paymentMethod !== 'COD' && paymentPlan === 'FULL_ADVANCE' && paymentCfg.onlineDiscountEnabled
      ? Math.round(((subtotal - couponDiscount) * Number(paymentCfg.onlineDiscountPercent || 0)) / 100)
      : 0;
  const total = Math.max(0, subtotal + deliveryCost - couponDiscount - paymentPlanDiscount);

  let partialAmount = 0;
  let dueAmount = total;
  if (paymentMethod !== 'COD') {
    if (paymentPlan === 'PARTIAL_50') {
      partialAmount = Math.round(total * 0.5);
      dueAmount = total - partialAmount;
    } else if (paymentPlan === 'PARTIAL_75') {
      partialAmount = Math.round(total * 0.75);
      dueAmount = total - partialAmount;
    } else if (paymentPlan === 'FULL_ADVANCE') {
      partialAmount = total;
      dueAmount = 0;
    }
  }

  // Live debounced incomplete checkout capture (syncs straight to /admin/incomplete-checkouts)
  useEffect(() => {
    if (placedOrder || items.length === 0) return;
    if (phone.trim().length < 7 && name.trim().length < 3) return;
    const t = setTimeout(() => {
      void clientApi('/incomplete-checkouts/capture', {
        method: 'POST',
        body: JSON.stringify({
          sessionKey,
          customer: { name, phone, email, address, district, thana },
          items: items.map((i) => ({
            productId: i.productId,
            slug: i.slug,
            title: i.title,
            quantity: i.quantity,
            unitPrice: i.price,
            image: i.image,
          })),
          subtotal,
          deliveryCharge: deliveryCost,
          total,
          source: 'Checkout',
        }),
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [name, phone, email, address, district, thana, items, subtotal, deliveryCost, total, sessionKey, placedOrder]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await clientApi<{ code: string; discount: number }>('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code: couponInput.trim(), subtotal }),
    });
    if (res.success && res.data) {
      setAppliedCoupon(res.data);
      toast.success(res.message || 'Coupon applied!');
    } else {
      toast.error(res.message || 'Invalid coupon');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    if (!agreeTerms) {
      toast.error('Please agree to the Terms and Conditions, Privacy Policy & Refund Policy');
      return;
    }
    if (paymentMethod === 'COD' && Number(paymentCfg.codMaxAmount || 0) > 0 && total > Number(paymentCfg.codMaxAmount)) {
      toast.error(`Cash on Delivery is available up to ${formatBDT(paymentCfg.codMaxAmount)}. Please select an online payment option.`);
      return;
    }
    setPlacing(true);
    const res = await clientApi('/orders', {
      method: 'POST',
      body: JSON.stringify({
        customer: { name, phone, email, address, district, thana, country: 'BANGLADESH' },
        billing: sameBilling ? undefined : { address: billingAddress, name, phone, email, district },
        items: items.map((i) => ({
          productId: i.productId,
          slug: i.slug,
          title: i.title,
          variation: i.variation,
          quantity: i.quantity,
          image: i.image,
        })),
        couponCode: appliedCoupon?.code,
        paymentMethod,
        paymentPlan: paymentMethod === 'COD' ? 'COD' : paymentPlan,
        paymentSenderPhone: paymentMethod === 'BKASH' || paymentMethod === 'NAGAD' ? paymentSenderPhone : undefined,
        paymentTransactionId: paymentMethod === 'BKASH' || paymentMethod === 'NAGAD' ? paymentTransactionId : undefined,
        customerNote: specialNote,
        source: 'WEB',
        sessionKey,
      }),
    });
    setPlacing(false);

    if (res.success && res.data) {
      clearCart();
      if (res.data.paymentGatewayUrl) {
        toast.success(`Order ${res.data.orderId} created — redirecting to secure payment gateway...`);
        window.location.href = res.data.paymentGatewayUrl;
        return;
      }
      setPlacedOrder(res.data);
      toast.success(`Order ${res.data.orderId} placed successfully!`);
    } else {
      toast.error(res.message || 'Failed to place order');
    }
  };

  if (placedOrder) {
    return (
      <div className="bg-slate-50 py-12 min-h-[70vh]">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center shadow-sm space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#041f1e]">Order Confirmed!</h1>
              <p className="text-sm text-slate-600 mt-1">
                Thank you, <strong>{placedOrder.customer.name}</strong>. Your Ghorer Bazar order has been received.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-xs">
              <div>
                <p className="text-slate-500">Order ID</p>
                <p className="font-bold text-[#041f1e] mt-0.5">{placedOrder.orderId}</p>
              </div>
              <div>
                <p className="text-slate-500">Invoice</p>
                <p className="font-bold text-[#041f1e] mt-0.5">{placedOrder.invoiceNumber}</p>
              </div>
              <div>
                <p className="text-slate-500">Payment</p>
                <p className="font-bold text-[#041f1e] mt-0.5">{placedOrder.payment.method}</p>
              </div>
              <div>
                <p className="text-slate-500">Total</p>
                <p className="font-extrabold text-[#f48721] mt-0.5">
                  {formatBDT(placedOrder.financials.total, true)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href={`/track/order?id=${encodeURIComponent(placedOrder.orderId)}`}
                className="px-6 py-2.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm"
              >
                Track Your Order
              </Link>
              <Link
                href="/"
                className="px-6 py-2.5 rounded-lg border border-slate-300 hover:border-[#041f1e] text-[#041f1e] font-bold text-sm"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50/70 py-6 sm:py-8 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-5">
          <Link href="/" className="hover:text-[#f48721]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#041f1e]">Checkout</span>
        </nav>

        {!user && (
          <div className="bg-white border border-orange-200 rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700">
              Have any account? Please login or register for faster checkout &amp; saved addresses.
            </p>
            <div className="flex gap-2">
              <Link
                href="/login?callbackUrl=/checkout"
                className="px-4 py-1.5 rounded-md bg-[#f48721] text-white text-xs font-bold hover:bg-[#dd7312]"
              >
                Login
              </Link>
              <Link
                href="/login?tab=register&callbackUrl=/checkout"
                className="px-4 py-1.5 rounded-md border border-[#041f1e] text-[#041f1e] text-xs font-bold hover:bg-[#041f1e] hover:text-white"
              >
                Register
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Shipping, Billing & Payment Method */}
          <div className="lg:col-span-7 space-y-6">
            {/* Saved Addresses if logged in */}
            {user && user.addresses && user.addresses.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="font-bold text-base text-[#041f1e] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#f48721]" />
                  <span>Found Saved Addresses</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {user.addresses.map((addr: any) => (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => {
                        setName(addr.name || name);
                        setPhone(addr.phone || phone);
                        setAddress(addr.address || '');
                        setDistrict(addr.district || 'Dhaka');
                        setThana(addr.thana || '');
                        toast.info(`Selected ${addr.label} address`);
                      }}
                      className="text-left p-3 rounded-lg border border-slate-200 hover:border-[#f48721] bg-slate-50/70 text-xs space-y-0.5"
                    >
                      <p className="font-bold text-[#041f1e]">{addr.label} — {addr.name}</p>
                      <p className="text-slate-600">{addr.phone}</p>
                      <p className="text-slate-600">{addr.address}, {addr.district}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping Address */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#041f1e] flex items-center gap-2 border-b border-slate-100 pb-3">
                <Truck className="w-5 h-5 text-[#f48721]" />
                <span>Shipping Address</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Address *</label>
                  <input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House, Road, Area / Village"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Select District *</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#f48721]"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Select Thana (Optional)</label>
                  {district === 'Dhaka' ? (
                    <select
                      value={thana}
                      onChange={(e) => setThana(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#f48721]"
                    >
                      <option value="">Select Thana (Optional)</option>
                      {DHAKA_THANAS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={thana}
                      onChange={(e) => setThana(e.target.value)}
                      placeholder="Upazila / Thana"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                    />
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-2">
                <input
                  type="checkbox"
                  checked={sameBilling}
                  onChange={(e) => setSameBilling(e.target.checked)}
                  className="accent-[#f48721]"
                />
                <span>Billing address is same as shipping address</span>
              </label>

              {!sameBilling && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Billing Address</label>
                  <input
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    placeholder="Enter separate billing address"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                  />
                </div>
              )}
            </div>

            {/* Payment Method & Choose Payment Plan (Exact ghorerbazar.com/checkout) */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#041f1e] flex items-center gap-2 border-b border-slate-100 pb-3">
                <CreditCard className="w-5 h-5 text-[#f48721]" />
                <span>Payment method</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paymentCfg.codEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('COD');
                      setPaymentPlan('COD');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      paymentMethod === 'COD'
                        ? 'border-[#f48721] bg-orange-50/70 ring-1 ring-[#f48721]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#041f1e]">Cash On Delivery</p>
                    <p className="text-xs text-slate-500 mt-0.5">Pay cash when parcel arrives</p>
                  </button>
                )}

                {paymentCfg.bkashEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('BKASH');
                      if (paymentPlan === 'COD') setPaymentPlan('FULL_ADVANCE');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      paymentMethod === 'BKASH'
                        ? 'border-[#e2136e] bg-pink-50/60 ring-1 ring-[#e2136e]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#e2136e]">Bkash</p>
                    <p className="text-xs text-slate-500 mt-0.5">Instant mobile payment</p>
                  </button>
                )}

                {paymentCfg.sslcommerzEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('ONLINE');
                      if (paymentPlan === 'COD') setPaymentPlan('FULL_ADVANCE');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      paymentMethod === 'ONLINE'
                        ? 'border-[#f48721] bg-orange-50/70 ring-1 ring-[#f48721]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#041f1e]">Online Payment</p>
                    <p className="text-xs text-slate-500 mt-0.5">Visa, Mastercard, SSLCommerz</p>
                  </button>
                )}

                {paymentCfg.nagadEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('NAGAD');
                      if (paymentPlan === 'COD') setPaymentPlan('FULL_ADVANCE');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      paymentMethod === 'NAGAD'
                        ? 'border-[#f48721] bg-orange-50/70 ring-1 ring-[#f48721]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-orange-700">Nagad</p>
                    <p className="text-xs text-slate-500 mt-0.5">Pay securely via Nagad</p>
                  </button>
                )}
              </div>

              {/* Choose Payment Plan (Exact copy from ghorerbazar.com/checkout) */}
              {paymentMethod !== 'COD' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#041f1e]">
                    Choose Payment Plan
                  </p>
                  <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentPlan"
                      checked={paymentPlan === 'PARTIAL_50'}
                      onChange={() => setPaymentPlan('PARTIAL_50')}
                      className="accent-[#f48721]"
                    />
                    <span>50% advance payment is required to confirm your order.</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentPlan"
                      checked={paymentPlan === 'PARTIAL_75'}
                      onChange={() => setPaymentPlan('PARTIAL_75')}
                      className="accent-[#f48721]"
                    />
                    <span>75% advance payment is required to confirm your order.</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentPlan"
                      checked={paymentPlan === 'FULL_ADVANCE'}
                      onChange={() => setPaymentPlan('FULL_ADVANCE')}
                      className="accent-[#f48721]"
                    />
                    <span>
                      Full payment advance
                      {paymentCfg.onlineDiscountEnabled && (
                        <strong className="ml-1.5 text-emerald-600">
                          (Extra {paymentCfg.onlineDiscountPercent}% OFF!)
                        </strong>
                      )}
                    </span>
                  </label>

                  {(paymentMethod === 'BKASH' || paymentMethod === 'NAGAD') && (
                    <div className="pt-3 mt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {paymentMethod === 'BKASH' ? 'bKash' : 'Nagad'} Sender Number (Optional)
                        </label>
                        <input
                          type="tel"
                          value={paymentSenderPhone}
                          onChange={(e) => setPaymentSenderPhone(e.target.value)}
                          placeholder="01XXXXXXXXX"
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white outline-none focus:border-[#f48721]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Transaction ID / TrxID (Optional)
                        </label>
                        <input
                          value={paymentTransactionId}
                          onChange={(e) => setPaymentTransactionId(e.target.value)}
                          placeholder="Enter TrxID for fast verification"
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white outline-none focus:border-[#f48721]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Special Notes (0 / 90 characters) */}
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>Special notes (Optional)</span>
                  <span className="text-slate-400 font-normal">{specialNote.length} / 90 characters</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={90}
                  value={specialNote}
                  onChange={(e) => setSpecialNote(e.target.value)}
                  placeholder="Delivery time preference or gate instructions..."
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm outline-none focus:border-[#f48721]"
                />
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Order Review, Coupon & Financial Summary */}
          <div className="lg:col-span-5 space-y-5 sticky top-24">
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#041f1e] border-b border-slate-100 pb-3">
                Order review ({items.length})
              </h2>

              {items.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-slate-500 mb-3">No items in your cart.</p>
                  <Link href="/" className="text-xs font-bold text-[#f48721] underline">
                    Return to Shop
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={`${item.slug}-${item.variation || ''}`} className="py-3 flex gap-3 items-center">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#041f1e] line-clamp-1">
                          {item.title}
                        </p>
                        {item.variation && (
                          <p className="text-[11px] text-slate-500">{item.variation}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-xs text-slate-500">Qty:</span>
                          <div className="flex items-center border border-slate-200 rounded">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.slug, item.quantity - 1, item.variation)}
                              className="px-1.5 py-0.5 hover:bg-slate-100"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-bold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.slug, item.quantity + 1, item.variation)}
                              className="px-1.5 py-0.5 hover:bg-slate-100"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-[#041f1e]">
                          {formatBDT(item.price * item.quantity, true)}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeItem(item.slug, item.variation)}
                          className="text-slate-400 hover:text-red-500 mt-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Coupon Box */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#f48721]" />
                  <span>Have any coupon or gift voucher?</span>
                </label>
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. GHORER10)"
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase outline-none focus:border-[#f48721]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white text-xs font-bold transition-colors"
                  >
                    Apply coupon
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs text-emerald-600 font-semibold">
                    Applied {appliedCoupon.code}: −{formatBDT(appliedCoupon.discount, true)}
                  </p>
                )}
              </div>

              {/* Exact Financial Breakdown */}
              <div className="pt-3 border-t border-slate-200 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Sub total</span>
                  <span className="font-semibold">{subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} BDT</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery cost ({district})</span>
                  <span className="font-semibold">
                    {deliveryCost === 0 ? '0 BDT (Free)' : `${deliveryCost.toLocaleString('en-US')} BDT`}
                  </span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Coupon Discount</span>
                    <span className="font-semibold">−{couponDiscount.toFixed(2)} BDT</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Payment Plan Discount</span>
                  <span className="font-semibold">{paymentPlanDiscount.toFixed(2)} BDT</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Partial Amount</span>
                  <span className="font-semibold">{partialAmount.toFixed(2)} BDT</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Due Amount</span>
                  <span className="font-semibold">{dueAmount.toFixed(2)} BDT</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#041f1e] pt-2.5 border-t border-slate-200">
                  <span>Total</span>
                  <span className="text-[#f48721]">{total.toLocaleString('en-US', { minimumFractionDigits: 2 })} BDT</span>
                </div>
              </div>

              {/* Terms Checkbox */}
              <label className="flex items-start gap-2 text-xs text-slate-600 pt-2">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 accent-[#f48721]"
                />
                <span>
                  I have read and agree to the{' '}
                  <Link href="/page/terms-conditions-2" className="text-[#f48721] underline">Terms and Conditions</Link>,{' '}
                  <Link href="/page/privacy-policy" className="text-[#f48721] underline">Privacy Policy</Link> &amp;{' '}
                  <Link href="/page/refund-policy" className="text-[#f48721] underline">Refund and Return Policy</Link>.
                </span>
              </label>

              <button
                type="submit"
                disabled={placing || items.length === 0}
                className="w-full py-3.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] disabled:bg-slate-300 text-white font-extrabold text-sm tracking-wide transition-colors cursor-pointer"
              >
                {placing ? 'Placing Order...' : 'Place order'}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-[#34be82]" />
                <span>100% Secure Checkout · Nationwide Delivery Guaranteed</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
