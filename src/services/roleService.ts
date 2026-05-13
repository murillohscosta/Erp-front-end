import { apiClient } from '@/services/api';
import type { Role } from '@/types/api';

export const roleService = {
  async listRoles(): Promise<Role[]> {
    const response = await apiClient.get<Role[]>('/roles');
    return response.data;
  },
};
