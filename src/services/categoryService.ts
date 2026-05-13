import { apiClient } from '@/services/api';
import type {
  Category,
  CreateCategoryRequest,
  PageResponse,
  UpdateCategoryRequest,
} from '@/types/api';

interface ListCategoriesParams {
  page?: number;
  size?: number;
  search?: string;
  active?: boolean;
}

export const categoryService = {
  async list(params: ListCategoriesParams = {}): Promise<PageResponse<Category>> {
    const response = await apiClient.get<PageResponse<Category>>('/categories', { params });
    return response.data;
  },

  async get(id: string): Promise<Category> {
    const response = await apiClient.get<Category>(`/categories/${id}`);
    return response.data;
  },

  async create(data: CreateCategoryRequest): Promise<Category> {
    const response = await apiClient.post<Category>('/categories', data);
    return response.data;
  },

  async update(id: string, data: UpdateCategoryRequest): Promise<Category> {
    const response = await apiClient.put<Category>(`/categories/${id}`, data);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  },
};
