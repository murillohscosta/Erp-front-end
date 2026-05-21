import { apiClient } from '@/services/api';
import type { DashboardDto, GroupBy, InventoryReportDto, SalesReportDto } from '@/types/api';

export const reportService = {
  async getDashboard(): Promise<DashboardDto> {
    const r = await apiClient.get<DashboardDto>('/reports/dashboard');
    return r.data;
  },

  async getSalesReport(params?: { startDate?: string; endDate?: string; groupBy?: GroupBy }): Promise<SalesReportDto> {
    const r = await apiClient.get<SalesReportDto>('/reports/sales', { params });
    return r.data;
  },

  async getInventoryReport(): Promise<InventoryReportDto> {
    const r = await apiClient.get<InventoryReportDto>('/reports/inventory');
    return r.data;
  },
};
