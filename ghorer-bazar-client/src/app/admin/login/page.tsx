'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Lock, Mail, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

function AdminLoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextPath = sp.get('next') || '/admin/dashboard';
  const setUser = useAuthStore((s) => s.setUser);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await clientApi<{ user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (res.success && res.data?.user) {
      if (!['admin', 'manager', 'staff'].includes(res.data.user.role)) {
        toast.error('This account does not have admin dashboard access');
        return;
      }
      setUser(res.data.user);
      toast.success(`Welcome back, ${res.data.user.fullName}`);
      router.push(nextPath);
      router.refresh();
    } else {
      toast.error(res.message || 'Invalid credentials');
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7fb] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#e7eaf0] rounded-2xl shadow-sm p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#fff4ea] text-[#f48721] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Ghorer Bazar Admin</h1>
          <p className="text-xs text-[#64748b]">
            Sign in to manage catalog, orders, POS, fraud check, CMS, and store settings
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                required
                type="email"
                autoComplete="email"
                placeholder="admin@yourdomain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 text-sm outline-none focus:border-[#f48721]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                required
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 text-sm outline-none focus:border-[#f48721]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#f48721]">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading...</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}
