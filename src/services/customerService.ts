import { apiClient } from '@/services/api';
import type {
  CreateCustomerRequest,
  Customer,
  PageResponse,
  UpdateCustomerRequest,
} from '@/types/api';

interface ListCustomersParams {
  page?: number;
  size?: number;
  search?: string;
  documentType?: string;
  active?: boolean;
}

export const customerService = {
  async list(params: ListCustomersParams = {}): Promise<PageResponse<Customer>> {
    const response = await apiClient.get<PageResponse<Customer>>('/customers', { params });
    return response.data;
  },

  async get(id: string): Promise<Customer> {
    const response = await apiClient.get<Customer>(`/customers/${id}`);
    return response.data;
  },

  async create(data: CreateCustomerRequest): Promise<Customer> {
    const response = await apiClient.post<Customer>('/customers', data);
    return response.data;
  },

  async update(id: string, data: UpdateCustomerRequest): Promise<Customer> {
    const response = await apiClient.put<Customer>(`/customers/${id}`, data);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/customers/${id}`);
  },
};
