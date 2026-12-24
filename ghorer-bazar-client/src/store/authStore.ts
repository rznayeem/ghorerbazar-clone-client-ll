'use client';

import { create } from 'zustand';
import { clientApi } from '@/lib/api';
import type { UserProfile } from '@/types';

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  hydrated: boolean;
  fetchMe: () => Promise<UserProfile | null>;
  setUser: (user: UserProfile | null) => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  hydrated: false,

  fetchMe: async () => {
    set({ loading: true });
    const res = await clientApi<UserProfile>('/auth/me');
    if (res.success && res.data) {
      set({ user: res.data, loading: false, hydrated: true });
      return res.data;
    }
    set({ user: null, loading: false, hydrated: true });
    return null;
  },

  setUser: (user) => set({ user, hydrated: true }),

  logout: async () => {
    await clientApi('/auth/logout', { method: 'POST' });
    set({ user: null, hydrated: true });
  },
}));
