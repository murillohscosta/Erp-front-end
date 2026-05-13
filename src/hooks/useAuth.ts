import { useCallback, useEffect } from 'react';
import { authService } from '@/services/authService';
import { getRefreshToken, useAuthStore } from '@/store/authStore';
import type { PermissionName } from '@/types/api';

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const storeLogin = useAuthStore((s) => s.login);
  const storeLogout = useAuthStore((s) => s.logout);
  const setUser = useAuthStore((s) => s.setUser);
  const setBootstrapping = useAuthStore((s) => s.setBootstrapping);
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        setBootstrapping(false);
        return;
      }

      if (accessToken) {
        try {
          const me = await authService.me();
          if (!cancelled) {
            setUser(me);
            setBootstrapping(false);
          }
          return;
        } catch {
          // fall through to refresh
        }
      }

      try {
        const refreshed = await authService.refreshToken(refreshToken);
        if (!cancelled) {
          storeLogin({
            accessToken: refreshed.accessToken,
            refreshToken: refreshed.refreshToken,
            tokenType: 'Bearer',
            expiresIn: refreshed.expiresIn,
            user: { id: '', email: '', name: '', roles: [] },
          });
          const me = await authService.me();
          if (!cancelled) setUser(me);
        }
      } catch {
        if (!cancelled) {
          storeLogout();
        }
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
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await authService.logout(refreshToken);
      } catch {
        // ignore errors on logout
      }
    }
    storeLogout();
  }, [storeLogout]);

  const checkPermission = useCallback(
    (permission: PermissionName) => hasPermission(permission),
    [hasPermission],
  );

  return { user, isAuthenticated, isBootstrapping, hasPermission: checkPermission, logout };
}
