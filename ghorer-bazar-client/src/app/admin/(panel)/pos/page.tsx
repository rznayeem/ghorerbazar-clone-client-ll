'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Minus, Plus, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { BD_DISTRICTS, formatBDT } from '@/lib/bdDistricts';
import type { Product } from '@/types';

interface PosLine {
  productId: string;
  title: string;
  price: number;
  stock: number;
  quantity: number;
  image: string;
}

export default function AdminPosPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [cart, setCart] = useState<PosLine[]>([]);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BKASH' | 'NAGAD' | 'COD'>('CASH');
  const [paidAmount, setPaidAmount] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [phone, setPhone] = useState('01700000000');
  const [address, setAddress] = useState('Rampura Store Counter');
  const [district, setDistrict] = useState('Dhaka');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastOrder, setLastOrder] = useState<any | null>(null);

  useEffect(() => {
    clientApi<Product[]>('/products?admin=true&limit=100').then((res) => {
      if (res.success) setProducts(res.data || []);
    });
  }, []);

  const filtered = products.filter((p) => {
    const term = q.trim().toLowerCase();
    if (!term) return true;
    return p.title.toLowerCase().includes(term) || (p.sku || '').toLowerCase().includes(term);
  });

  const addToPosCart = (p: Product) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === p._id);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(next[idx].quantity + 1, p.stock || 999) };
        return next;
      }
      return [...prev, { productId: p._id, title: p.title, price: p.price, stock: p.stock, quantity: 1, image: p.image }];
    });
  };

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = Math.max(0, subtotal + Number(deliveryCharge || 0) - Number(discount || 0));
  const paidNum = paidAmount !== '' ? Number(paidAmount) : total;
  const changeDue = Math.max(0, paidNum - total);

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length) {
      toast.error('Add at least one product to POS cart');
      return;
    }
    setSaving(true);
    const res = await clientApi('/orders/pos', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity, unitPrice: c.price })),
        customerName,
        phone,
        address,
        district,
        deliveryCharge: Number(deliveryCharge || 0),
        discount: Number(discount || 0),
        paymentMethod,
        paidAmount: paidNum,
        note,
      }),
    });
    setSaving(false);
    if (res.success && res.data) {
      setLastOrder(res.data);
      setCart([]);
      setDiscount(0);
      setPaidAmount('');
      toast.success(`POS Order ${res.data.orderId} completed!`);
    } else toast.error(res.message || 'POS sale failed');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">POS — Point of Sale</h1>
          <p className="text-xs text-[#64748b]">Tap products to ring up instant counter &amp; phone orders with real-time stock deduction</p>
        </div>
        {lastOrder && (
          <Link href={`/admin/orders/${lastOrder._id}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Print Receipt ({lastOrder.orderId})</span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Scan barcode or search product name..."
              className="w-full bg-white border border-[#e7eaf0] rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#f48721]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[72vh] overflow-y-auto pr-1">
            {filtered.map((p) => (
              <button
                key={p._id}
                type="button"
                onClick={() => addToPosCart(p)}
                className="text-left bg-white border border-[#e7eaf0] hover:border-[#f48721] rounded-xl p-3 transition-all flex flex-col justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <img src={p.image} alt={p.title} className="w-11 h-11 rounded-lg object-cover border shrink-0" />
                  <p className="text-xs font-bold text-[#0f172a] line-clamp-2">{p.title}</p>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                  <span className="font-extrabold text-[#f48721]">{formatBDT(p.price)}</span>
                  <span className="text-[10px] text-slate-500">{p.stock} in stock</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: POS Cart & Checkout */}
        <form onSubmit={handleCompleteSale} className="lg:col-span-5 bg-white border border-[#e7eaf0] rounded-2xl p-5 space-y-4 sticky top-20">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-base flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#f48721]" />
              <span>POS Cart ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
            </h2>
            {cart.length > 0 && (
              <button type="button" onClick={() => setCart([])} className="text-xs text-red-600 font-bold">Clear</button>
            )}
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
            {cart.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Tap any product on the left to add it</p>
            ) : (
              cart.map((c) => (
                <div key={c.productId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#0f172a] truncate">{c.title}</p>
                    <p className="text-slate-500">{formatBDT(c.price)} each</p>
                  </div>
                  <div className="flex items-center gap-1 border border-slate-200 rounded">
                    <button type="button" onClick={() => setCart((p) => p.map((x) => x.productId === c.productId ? { ...x, quantity: Math.max(1, x.quantity - 1) } : x))} className="p-1"><Minus className="w-3 h-3" /></button>
                    <span className="px-2 font-bold">{c.quantity}</span>
                    <button type="button" onClick={() => setCart((p) => p.map((x) => x.productId === c.productId ? { ...x, quantity: x.quantity + 1 } : x))} className="p-1"><Plus className="w-3 h-3" /></button>
                  </div>
                  <span className="font-bold w-16 text-right">{formatBDT(c.price * c.quantity)}</span>
                  <button type="button" onClick={() => setCart((p) => p.filter((x) => x.productId !== c.productId))} className="text-slate-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-slate-100">
            <div><label className="block font-bold mb-1">Delivery Charge (৳)</label><input type="number" value={deliveryCharge} onChange={(e) => setDeliveryCharge(Number(e.target.value))} className="w-full border border-slate-300 rounded px-2.5 py-1.5" /></div>
            <div><label className="block font-bold mb-1">Discount (৳)</label><input type="number" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="w-full border border-slate-300 rounded px-2.5 py-1.5" /></div>
            <div>
              <label className="block font-bold mb-1">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)} className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white">
                <option value="CASH">Cash</option>
                <option value="BKASH">bKash</option>
                <option value="NAGAD">Nagad</option>
                <option value="COD">COD (Delivery)</option>
              </select>
            </div>
            <div><label className="block font-bold mb-1">Paid Amount (৳)</label><input type="number" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} placeholder={String(total)} className="w-full border border-slate-300 rounded px-2.5 py-1.5" /></div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs border-t border-slate-100 pt-3">
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" className="border border-slate-300 rounded px-2.5 py-1.5" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="border border-slate-300 rounded px-2.5 py-1.5" />
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" className="border border-slate-300 rounded px-2.5 py-1.5" />
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="border border-slate-300 rounded px-2.5 py-1.5 bg-white">
              {BD_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="POS Note (optional)" className="col-span-2 border border-slate-300 rounded px-2.5 py-1.5" />
          </div>

          <div className="bg-slate-50 rounded-xl p-3 space-y-1 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span className="font-bold">{formatBDT(subtotal)}</span></div>
            <div className="flex justify-between text-base font-extrabold text-[#0f172a]"><span>Total Payable</span><span className="text-[#f48721]">{formatBDT(total)}</span></div>
            {changeDue > 0 && <div className="flex justify-between text-emerald-600 font-bold"><span>Change Due</span><span>{formatBDT(changeDue)}</span></div>}
          </div>

          <button type="submit" disabled={saving || cart.length === 0} className="w-full py-3 rounded-xl bg-[#f48721] hover:bg-[#dd7312] disabled:bg-slate-300 text-white font-extrabold text-sm">
            {saving ? 'Completing Sale...' : `Complete POS Order (${formatBDT(total)})`}
          </button>
        </form>
      </div>
    </div>
  );
}
