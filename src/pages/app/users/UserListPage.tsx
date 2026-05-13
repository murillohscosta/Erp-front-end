import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, RefreshCw, UserX } from 'lucide-react';
import { userService } from '@/services/userService';
import { useAuthStore } from '@/store/authStore';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import type { ApiErrorResponse, PageResponse, RoleName, User } from '@/types/api';

const PAGE_SIZE = 20;

export function UserListPage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [data, setData] = useState<PageResponse<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [enabledFilter, setEnabledFilter] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchUsers = useCallback(
    async (p: number, q: string, enabled: string, role: string) => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string | number | boolean> = {
          page: p,
          size: PAGE_SIZE,
        };
        if (q) params.search = q;
        if (enabled !== '') params.enabled = enabled === 'true';
        if (role) params.role = role;
        const result = await userService.listUsers(params as Parameters<typeof userService.listUsers>[0]);
        setData(result);
      } catch (err) {
        setError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchUsers(page, search, enabledFilter, roleFilter);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [page, search, enabledFilter, roleFilter, fetchUsers]);

  async function handleToggleEnabled(user: User) {
    try {
      await userService.updateUser(user.id, {
        name: user.name,
        enabled: !user.enabled,
        roles: user.roles,
      });
      void fetchUsers(page, search, enabledFilter, roleFilter);
    } catch (err) {
      alert(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Usuários</h1>
        {hasPermission('USER_CREATE') && (
          <button
            onClick={() => navigate('/users/new')}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Novo Usuário
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Buscar por nome ou email..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />
        <select
          value={enabledFilter}
          onChange={(e) => { setEnabledFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os status</option>
          <option value="true">Ativos</option>
          <option value="false">Inativos</option>
        </select>
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todas as roles</option>
          <option value="ADMIN">ADMIN</option>
          <option value="GESTOR">GESTOR</option>
          <option value="OPERADOR">OPERADOR</option>
        </select>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center p-12 gap-3">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={() => fetchUsers(page, search, enabledFilter, roleFilter)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
            >
              <RefreshCw size={14} /> Tentar novamente
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Nome</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Email</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Roles</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.content.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Nenhum usuário encontrado.
                  </td>
                </tr>
              ) : (
                data?.content.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{user.name}</td>
                    <td className="px-4 py-3 text-slate-600">{user.email}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role: RoleName) => (
                          <span
                            key={role}
                            className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          user.enabled
                            ? 'bg-green-100 text-green-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {user.enabled ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {hasPermission('USER_UPDATE') && (
                          <button
                            onClick={() => navigate(`/users/${user.id}/edit`)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Editar"
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {hasPermission('USER_DELETE') && (
                          <button
                            onClick={() => handleToggleEnabled(user)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-red-600"
                            title={user.enabled ? 'Desativar' : 'Ativar'}
                          >
                            <UserX size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>
            Página {data.page + 1} de {data.totalPages} · {data.totalElements} usuários
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={data.page === 0}
              className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-40 hover:bg-slate-50"
            >
              Anterior
            </button>
            <button
              onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))}
              disabled={data.page >= data.totalPages - 1}
              className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-40 hover:bg-slate-50"
            >
              Próximo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
