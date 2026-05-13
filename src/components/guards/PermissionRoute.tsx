import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import type { PermissionName } from '@/types/api';

interface PermissionRouteProps {
  permission: PermissionName;
}

export function PermissionRoute({ permission }: PermissionRouteProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  if (!hasPermission(permission)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
