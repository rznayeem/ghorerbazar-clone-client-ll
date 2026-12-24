'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, Lock, Phone, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/home';
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const setUser = useAuthStore((s) => s.setUser);

  const [mode, setMode] = useState<'login' | 'register'>(initialTab);
  // OTP login
  const [otpPhone, setOtpPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  // Password login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Register
  const [fullName, setFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await clientApi('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone: otpPhone }),
    });
    setBusy(false);
    if (res.success) {
      setOtpSent(true);
      toast.success(res.message || 'Verification code sent via SMS');
    } else {
      toast.error(res.message || 'Failed to send OTP');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await clientApi<{ user: any }>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone: otpPhone, otp: otpCode }),
    });
    setBusy(false);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      toast.success('Signed in with mobile number!');
      router.push(callbackUrl);
    } else {
      toast.error(res.message || 'Invalid OTP');
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await clientApi<{ user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      toast.success(`Welcome back, ${res.data.user.fullName}!`);
      if (['admin', 'manager', 'staff'].includes(res.data.user.role) && callbackUrl === '/home') {
        router.push('/admin/dashboard');
      } else {
        router.push(callbackUrl);
      }
    } else {
      toast.error(res.message || 'Invalid credentials');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await clientApi<{ user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, phone: regPhone, password }),
    });
    setBusy(false);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      toast.success('Account created successfully!');
      router.push(callbackUrl);
    } else {
      toast.error(res.message || 'Registration failed');
    }
  };

  return (
    <div className="bg-slate-50 py-10 sm:py-14 min-h-[75vh]">
      <div className="max-w-md mx-auto px-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-extrabold text-[#041f1e]">
              {mode === 'login' ? 'Signin' : 'Register account'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {mode === 'login' ? 'Access your account securely' : 'Create your Ghorer Bazar account'}
            </p>
          </div>

          {mode === 'login' ? (
            <div className="space-y-6">
              {/* Mobile OTP Login (Exact ghorerbazar.com/login) */}
              <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#041f1e] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#f48721]" />
                  <span>Login With Mobile Number</span>
                </p>
                <input
                  required
                  type="tel"
                  value={otpPhone}
                  onChange={(e) => setOtpPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                />
                {otpSent && (
                  <input
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit SMS verification code"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                  />
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm"
                >
                  {otpSent ? 'Verify OTP & Signin' : 'Send OTP'}
                </button>
              </form>

              <div className="relative flex items-center justify-center">
                <span className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-xs font-bold text-slate-400 absolute">OR</span>
              </div>

              {/* Login With Credentials */}
              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#041f1e] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#f48721]" />
                  <span>Login With Credentials</span>
                </p>
                <input
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email or Mobile Number"
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
                />
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" defaultChecked className="accent-[#f48721]" />
                    <span>Remember me</span>
                  </label>
                  <Link href="/admin/login" className="text-[#f48721] hover:underline font-semibold">
                    Admin Login →
                  </Link>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-lg bg-[#041f1e] hover:bg-[#083836] text-white font-bold text-sm flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{busy ? 'Signing in...' : 'Sign In'}</span>
                </button>
              </form>

              <p className="text-center text-xs text-slate-600">
                Don&apos;t have any account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-[#f48721] font-bold hover:underline"
                >
                  Register account
                </button>
              </p>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address *"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
              />
              <input
                type="tel"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="Phone Number (01XXXXXXXXX)"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
              />
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 characters) *"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#f48721]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>{busy ? 'Creating...' : 'Create Account'}</span>
              </button>
              <p className="text-center text-xs text-slate-600">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[#f48721] font-bold hover:underline"
                >
                  Signin
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading login...</div>}>
      <LoginContent />
    </Suspense>
  );
}
