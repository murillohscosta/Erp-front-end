import { useCallback, useEffect } from 'react';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import type { PermissionName } from '@/types/api';

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const storeLogout = useAuthStore((s) => s.logout);
  const setUser = useAuthStore((s) => s.setUser);
  const setBootstrapping = useAuthStore((s) => s.setBootstrapping);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      // If we already have an access token in memory (same session), validate it
      if (accessToken) {
        try {
          const me = await authService.me();
          if (!cancelled) {
            setUser(me);
            setBootstrapping(false);
          }
          return;
        } catch {
          // Token may be expired — fall through to cookie refresh
        }
      }

      // Attempt refresh via httpOnly cookie (sent automatically by browser)
      try {
        const refreshed = await authService.refreshToken();
        if (!cancelled) {
          setAccessToken(refreshed.accessToken);
          const me = await authService.me();
          if (!cancelled) setUser(me);
        }
      } catch {
        if (!cancelled) storeLogout();
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // ignore errors on logout
    }
    storeLogout();
  }, [storeLogout]);

  const checkPermission = useCallback(
    (permission: PermissionName) => hasPermission(permission),
    [hasPermission],
  );

  return { user, isAuthenticated, isBootstrapping, hasPermission: checkPermission, logout };
}
