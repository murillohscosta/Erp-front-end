import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { getAccessToken, getRefreshToken, useAuthStore } from '@/store/authStore';
import type { ApiErrorResponse, RefreshResponse } from '@/types/api';

const REFRESH_TOKEN_KEY = 'erp.refreshToken';

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshInFlight: Promise<string | null> | null = null;

async function performRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await axios.post<RefreshResponse>(
      `${env.apiBaseUrl}/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 15000 },
    );
    const { accessToken, refreshToken: newRefresh } = response.data;
    localStorage.setItem(REFRESH_TOKEN_KEY, newRefresh);
    useAuthStore.getState().setAccessToken(accessToken);
    return accessToken;
  } catch {
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    const isAuthRoute =
      original?.url?.includes('/auth/login') || original?.url?.includes('/auth/refresh');

    if (status === 401 && !isAuthRoute && original && !original._retry) {
      original._retry = true;

      if (!refreshInFlight) {
        refreshInFlight = performRefresh().finally(() => {
          refreshInFlight = null;
        });
      }

      const newToken = await refreshInFlight;

      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient.request(original as AxiosRequestConfig);
      }

      useAuthStore.getState().logout();
      window.location.href = '/login';
    }

    if (error.response?.data) {
      return Promise.reject(error.response.data as ApiErrorResponse);
    }
    return Promise.reject(error);
  },
);
