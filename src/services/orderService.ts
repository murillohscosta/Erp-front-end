import { apiClient } from '@/services/api';
import type {
  AddOrderItemRequest,
  CancelOrderRequest,
  CreateOrderRequest,
  Order,
  OrderSummary,
  PageResponse,
  UpdateOrderItemRequest,
  UpdateOrderRequest,
} from '@/types/api';

interface ListOrdersParams {
  page?: number;
  size?: number;
  status?: string;
  customerId?: string;
}

export const orderService = {
  async list(params: ListOrdersParams = {}): Promise<PageResponse<OrderSummary>> {
    const response = await apiClient.get<PageResponse<OrderSummary>>('/orders', { params });
    return response.data;
  },

  async get(id: string): Promise<Order> {
    const response = await apiClient.get<Order>(`/orders/${id}`);
    return response.data;
  },

  async create(data: CreateOrderRequest): Promise<Order> {
    const response = await apiClient.post<Order>('/orders', data);
    return response.data;
  },

  async update(id: string, data: UpdateOrderRequest): Promise<Order> {
    const response = await apiClient.put<Order>(`/orders/${id}`, data);
    return response.data;
  },

  async addItem(orderId: string, data: AddOrderItemRequest): Promise<Order> {
    const response = await apiClient.post<Order>(`/orders/${orderId}/items`, data);
    return response.data;
  },

  async updateItem(orderId: string, itemId: string, data: UpdateOrderItemRequest): Promise<Order> {
    const response = await apiClient.patch<Order>(`/orders/${orderId}/items/${itemId}`, data);
    return response.data;
  },

  async removeItem(orderId: string, itemId: string): Promise<Order> {
    const response = await apiClient.delete<Order>(`/orders/${orderId}/items/${itemId}`);
    return response.data;
  },

  async confirm(id: string): Promise<Order> {
    const response = await apiClient.post<Order>(`/orders/${id}/confirm`);
    return response.data;
  },

  async invoice(id: string): Promise<Order> {
    const response = await apiClient.post<Order>(`/orders/${id}/invoice`);
    return response.data;
  },

  async cancel(id: string, data: CancelOrderRequest): Promise<Order> {
    const response = await apiClient.post<Order>(`/orders/${id}/cancel`, data);
    return response.data;
  },
};
