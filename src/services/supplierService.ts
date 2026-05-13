import { apiClient } from '@/services/api';
import type {
  CreateSupplierRequest,
  PageResponse,
  Supplier,
  UpdateSupplierRequest,
} from '@/types/api';

interface ListSuppliersParams {
  page?: number;
  size?: number;
  search?: string;
  active?: boolean;
}

export const supplierService = {
  async list(params: ListSuppliersParams = {}): Promise<PageResponse<Supplier>> {
    const response = await apiClient.get<PageResponse<Supplier>>('/suppliers', { params });
    return response.data;
  },

  async get(id: string): Promise<Supplier> {
    const response = await apiClient.get<Supplier>(`/suppliers/${id}`);
    return response.data;
  },

  async create(data: CreateSupplierRequest): Promise<Supplier> {
    const response = await apiClient.post<Supplier>('/suppliers', data);
    return response.data;
  },

  async update(id: string, data: UpdateSupplierRequest): Promise<Supplier> {
    const response = await apiClient.put<Supplier>(`/suppliers/${id}`, data);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/suppliers/${id}`);
  },
};
