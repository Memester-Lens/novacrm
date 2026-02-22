import { create } from 'zustand';
import { apiClient } from '../api/client';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  avatarUrl: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; firstName: string; lastName: string }) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('novacrm_token'),
  isAuthenticated: false,
  isLoading: true,

  login: async (email: string, password: string) => {
    const res = await apiClient<{ data: { token: string; user: User } }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    localStorage.setItem('novacrm_token', res.data.token);
    set({ user: res.data.user, token: res.data.token, isAuthenticated: true });
  },

  register: async (data) => {
    const res = await apiClient<{ data: { token: string; user: User } }>('/auth/register', {
      method: 'POST',
      body: data,
    });
    localStorage.setItem('novacrm_token', res.data.token);
    set({ user: res.data.user, token: res.data.token, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('novacrm_token');
    set({ user: null, token: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    const token = localStorage.getItem('novacrm_token');
    if (!token) {
      set({ isLoading: false, isAuthenticated: false });
      return;
    }
    try {
      const res = await apiClient<{ data: User }>('/auth/me');
      set({ user: res.data, token, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem('novacrm_token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
