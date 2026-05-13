import { apiClient } from '@/services/api';
import type { AuditLog, PageResponse } from '@/types/api';

interface ListAuditLogsParams {
  page?: number;
  size?: number;
  userId?: string;
  action?: string;
  from?: string;
  to?: string;
}

export const auditService = {
  async listAuditLogs(params: ListAuditLogsParams = {}): Promise<PageResponse<AuditLog>> {
    const response = await apiClient.get<PageResponse<AuditLog>>('/audit-logs', { params });
    return response.data;
  },
};
