import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "../types";
import { clearTokens, getAccessToken, setTokens } from "../lib/auth";

type AuthState = {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (params: { user: User; accessToken: string; refreshToken: string }) => void;
  logout: () => void;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setLoading: (loading: boolean) => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: typeof window !== "undefined" ? getAccessToken() : null,
      isAuthenticated: false,
      isLoading: true,

      login: ({ user, accessToken, refreshToken }) => {
        setTokens(accessToken, refreshToken);
        set({ user, accessToken, isAuthenticated: true, isLoading: false });
      },

      logout: () => {
        clearTokens();
        set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
      },

      setUser: (user) => {
        set({ user });
        const token = get().accessToken;
        set({ isAuthenticated: Boolean(user && token) });
      },

      setToken: (token) => {
        set({ accessToken: token, isAuthenticated: Boolean(token && get().user) });
      },

      setLoading: (loading) => set({ isLoading: loading })
    }),
    {
      name: "cc_auth_store",
      partialize: (state) => ({ user: state.user, accessToken: state.accessToken })
    }
  )
);
