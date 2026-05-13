import { apiClient } from '@/services/api';
import type {
  CreateProductRequest,
  PageResponse,
  Product,
  UpdateProductRequest,
} from '@/types/api';

interface ListProductsParams {
  page?: number;
  size?: number;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  active?: boolean;
  lowStock?: boolean;
}

export const productService = {
  async list(params: ListProductsParams = {}): Promise<PageResponse<Product>> {
    const response = await apiClient.get<PageResponse<Product>>('/products', { params });
    return response.data;
  },

  async get(id: string): Promise<Product> {
    const response = await apiClient.get<Product>(`/products/${id}`);
    return response.data;
  },

  async create(data: CreateProductRequest): Promise<Product> {
    const response = await apiClient.post<Product>('/products', data);
    return response.data;
  },

  async update(id: string, data: UpdateProductRequest): Promise<Product> {
    const response = await apiClient.put<Product>(`/products/${id}`, data);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },
};
