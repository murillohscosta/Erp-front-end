import { apiClient } from '@/services/api';
import type { LoginRequest, LoginResponse, RefreshResponse, User } from '@/types/api';

export const authService = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/login', data);
    return response.data;
  },

  async refreshToken(): Promise<RefreshResponse> {
    // Cookie is sent automatically via withCredentials — no token in body needed
    const response = await apiClient.post<RefreshResponse>('/auth/refresh', {});
    return response.data;
  },

  async logout(): Promise<void> {
    // Cookie is sent automatically via withCredentials — no token in body needed
    await apiClient.post('/auth/logout', {});
  },

  async me(): Promise<User> {
    const response = await apiClient.get<User>('/auth/me');
    return response.data;
  },
};
