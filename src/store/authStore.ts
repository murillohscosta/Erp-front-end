import { create } from 'zustand';
import type { LoginResponse, PermissionName, RoleName, User } from '@/types/api';

const REFRESH_TOKEN_KEY = 'erp.refreshToken';

const ROLE_PERMISSIONS: Record<RoleName, PermissionName[]> = {
  ADMIN: [
    'USER_READ', 'USER_CREATE', 'USER_UPDATE', 'USER_DELETE',
    'ROLE_READ', 'ROLE_ASSIGN',
    'AUDIT_READ', 'REPORT_READ', 'SALES_OPERATE',
    'CATEGORY_READ', 'CATEGORY_CREATE', 'CATEGORY_UPDATE', 'CATEGORY_DELETE',
    'SUPPLIER_READ', 'SUPPLIER_CREATE', 'SUPPLIER_UPDATE', 'SUPPLIER_DELETE',
    'CUSTOMER_READ', 'CUSTOMER_CREATE', 'CUSTOMER_UPDATE', 'CUSTOMER_DELETE',
    'PRODUCT_READ', 'PRODUCT_CREATE', 'PRODUCT_UPDATE', 'PRODUCT_DELETE',
    'STOCK_MOVE',
    'ORDER_READ', 'ORDER_CREATE', 'ORDER_UPDATE', 'ORDER_CANCEL', 'ORDER_INVOICE',
  ],
  GESTOR: [
    'USER_READ', 'ROLE_READ', 'AUDIT_READ', 'REPORT_READ', 'SALES_OPERATE',
    'CATEGORY_READ', 'CATEGORY_CREATE', 'CATEGORY_UPDATE',
    'SUPPLIER_READ', 'SUPPLIER_CREATE', 'SUPPLIER_UPDATE',
    'CUSTOMER_READ', 'CUSTOMER_CREATE', 'CUSTOMER_UPDATE',
    'PRODUCT_READ', 'PRODUCT_CREATE', 'PRODUCT_UPDATE',
    'STOCK_MOVE',
    'ORDER_READ', 'ORDER_CREATE', 'ORDER_UPDATE', 'ORDER_CANCEL', 'ORDER_INVOICE',
  ],
  OPERADOR: [
    'SALES_OPERATE',
    'CATEGORY_READ', 'SUPPLIER_READ',
    'CUSTOMER_READ', 'CUSTOMER_CREATE', 'CUSTOMER_UPDATE',
    'PRODUCT_READ',
    'STOCK_MOVE',
    'ORDER_READ', 'ORDER_CREATE', 'ORDER_UPDATE',
  ],
};

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  login: (response: LoginResponse) => void;
  logout: () => void;
  setAccessToken: (token: string) => void;
  setUser: (user: User) => void;
  setBootstrapping: (value: boolean) => void;
  hasPermission: (permission: PermissionName) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isBootstrapping: true,

  login: (response: LoginResponse) => {
    localStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
    set({
      accessToken: response.accessToken,
      user: {
        id: response.user.id,
        email: response.user.email,
        name: response.user.name,
        enabled: true,
        roles: response.user.roles,
        lastLoginAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      isAuthenticated: true,
      isBootstrapping: false,
    });
  },

  logout: () => {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    set({ user: null, accessToken: null, isAuthenticated: false, isBootstrapping: false });
  },

  setAccessToken: (token: string) => {
    set({ accessToken: token });
  },

  setUser: (user: User) => {
    set({ user, isAuthenticated: true });
  },

  setBootstrapping: (value: boolean) => {
    set({ isBootstrapping: value });
  },

  hasPermission: (permission: PermissionName) => {
    const { user } = get();
    if (!user) return false;
    return user.roles.some((role) => ROLE_PERMISSIONS[role]?.includes(permission));
  },
}));

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken;
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}
