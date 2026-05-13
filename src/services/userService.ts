import { apiClient } from '@/services/api';
import type {
  CreateUserRequest,
  PageResponse,
  RoleName,
  UpdateMeRequest,
  UpdateUserRequest,
  User,
} from '@/types/api';

interface ListUsersParams {
  page?: number;
  size?: number;
  search?: string;
  enabled?: boolean;
  role?: RoleName;
}

export const userService = {
  async listUsers(params: ListUsersParams = {}): Promise<PageResponse<User>> {
    const response = await apiClient.get<PageResponse<User>>('/users', { params });
    return response.data;
  },

  async getUser(id: string): Promise<User> {
    const response = await apiClient.get<User>(`/users/${id}`);
    return response.data;
  },

  async createUser(data: CreateUserRequest): Promise<User> {
    const response = await apiClient.post<User>('/users', data);
    return response.data;
  },

  async updateUser(id: string, data: UpdateUserRequest): Promise<User> {
    const response = await apiClient.put<User>(`/users/${id}`, data);
    return response.data;
  },

  async updateMe(data: UpdateMeRequest): Promise<User> {
    const response = await apiClient.patch<User>('/users/me', data);
    return response.data;
  },

  async deleteUser(id: string): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },
};
