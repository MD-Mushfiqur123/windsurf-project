"use client";

import { useCallback, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import type { User } from "../types";

type LoginResponse = {
  user: User;
  tokens: {
    access_token: string;
    refresh_token: string;
  };
};

type RegisterResponse = {
  message: string;
};

type MeResponse = {
  user: User;
};

export function useAuth() {
  const { user, isAuthenticated, isLoading, login, logout, setUser, setLoading } = useAuthStore();

  const loginMutation = useMutation({
    mutationFn: async (params: { login: string; password: string; remember_me?: boolean }) => {
      const res = await api.post<{ success: true; data: LoginResponse }>("/auth/login", params);
      return res.data.data;
    },
    onSuccess: (data) => {
      login({ user: data.user, accessToken: data.tokens.access_token, refreshToken: data.tokens.refresh_token });
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error?.message ?? "Login failed";
      toast.error(msg);
    }
  });

  const registerMutation = useMutation({
    mutationFn: async (params: { username: string; email: string; password: string }) => {
      const res = await api.post<{ success: true; data: RegisterResponse }>("/auth/register", params);
      return res.data.data;
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error?.message ?? "Registration failed";
      toast.error(msg);
    }
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const refreshToken = typeof window !== "undefined" ? window.localStorage.getItem("cc_refresh_token") : null;
      if (refreshToken) {
        await api.post("/auth/logout", { refresh_token: refreshToken });
      }
    },
    onSettled: () => {
      logout();
    }
  });

  const register = useCallback(
    async (params: { username: string; email: string; password: string }) => {
      const data = await registerMutation.mutateAsync(params);
      toast.success(data.message);
      return data;
    },
    [registerMutation]
  );

  const signIn = useCallback(
    async (params: { login: string; password: string; remember_me?: boolean }) => {
      await loginMutation.mutateAsync(params);
    },
    [loginMutation]
  );

  const signOut = useCallback(async () => {
    await logoutMutation.mutateAsync();
  }, [logoutMutation]);

  const forgotPasswordMutation = useMutation({
    mutationFn: async (params: { email: string }) => {
      const res = await api.post("/auth/forgot-password", params);
      return res.data;
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error?.message ?? "Request failed";
      toast.error(msg);
    },
    onSuccess: () => {
      toast.success("If the email exists, a reset link has been sent.");
    }
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async (params: { token: string; new_password: string }) => {
      const res = await api.post("/auth/reset-password", params);
      return res.data;
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error?.message ?? "Reset failed";
      toast.error(msg);
    },
    onSuccess: () => {
      toast.success("Password successfully reset");
    }
  });

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const token = typeof window !== "undefined" ? window.localStorage.getItem("cc_access_token") : null;
        if (!token) {
          if (mounted) setLoading(false);
          return;
        }
        const res = await api.get<{ success: true; data: MeResponse }>("/auth/me");
        if (mounted) {
          setUser(res.data.data.user);
          setLoading(false);
        }
      } catch {
        if (mounted) {
          logout();
        }
      }
    };

    void init();

    return () => {
      mounted = false;
    };
  }, [logout, setLoading, setUser]);

  return {
    user,
    isAuthenticated,
    isLoading,
    login: signIn,
    logout: signOut,
    register,
    forgotPassword: (email: string) => forgotPasswordMutation.mutateAsync({ email }),
    resetPassword: (token: string, new_password: string) => resetPasswordMutation.mutateAsync({ token, new_password })
  };
}
