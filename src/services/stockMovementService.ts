import { apiClient } from '@/services/api';
import type {
  CreateStockMovementRequest,
  PageResponse,
  StockMovement,
  StockMovementType,
} from '@/types/api';

interface ListMovementsParams {
  page?: number;
  size?: number;
  productId?: string;
  type?: StockMovementType;
  from?: string;
  to?: string;
}

export const stockMovementService = {
  async list(params: ListMovementsParams = {}): Promise<PageResponse<StockMovement>> {
    const response = await apiClient.get<PageResponse<StockMovement>>('/stock-movements', {
      params,
    });
    return response.data;
  },

  async create(data: CreateStockMovementRequest): Promise<StockMovement> {
    const response = await apiClient.post<StockMovement>('/stock-movements', data);
    return response.data;
  },
};
