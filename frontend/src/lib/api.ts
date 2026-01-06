import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { clearTokens, getAccessToken, getRefreshToken, setAccessToken } from "./auth";

const baseURL = process.env.NEXT_PUBLIC_API_URL;

type RefreshResponse = {
  tokens: {
    access_token: string;
    refresh_token: string;
  };
};

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(api: AxiosInstance) {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error("Missing refresh token");
  }

  const res = await api.post<{ success: true; data: RefreshResponse }>("/auth/refresh", {
    refresh_token: refreshToken
  });

  const access = res.data.data.tokens.access_token;
  const newRefresh = res.data.data.tokens.refresh_token;

  setAccessToken(access);
  if (typeof window !== "undefined") {
    window.localStorage.setItem("cc_refresh_token", newRefresh);
  }

  return access;
}

export const api: AxiosInstance = axios.create({
  baseURL,
  timeout: 20_000
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config;

    if (!original) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const isAuthRequest = original.url?.includes("/auth/");

    if (status === 401 && !isAuthRequest && !(original as any)._retry) {
      (original as any)._retry = true;

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken(api).finally(() => {
          refreshPromise = null;
        });
      }

      try {
        const newAccess = await refreshPromise;
        original.headers = original.headers ?? {};
        (original.headers as any).authorization = `Bearer ${newAccess}`;
        return api.request(original);
      } catch (e) {
        clearTokens();
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        return Promise.reject(e);
      }
    }

    return Promise.reject(error);
  }
);
