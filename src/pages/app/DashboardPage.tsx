import { useEffect, useState } from 'react';
import { AlertTriangle, Package, Users } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { productService } from '@/services/productService';
import { customerService } from '@/services/customerService';

interface Metrics {
  totalProducts: number;
  lowStockCount: number;
  totalCustomers: number;
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  useEffect(() => {
    async function load() {
      const result: Metrics = { totalProducts: 0, lowStockCount: 0, totalCustomers: 0 };
      if (hasPermission('PRODUCT_READ')) {
        const [all, lowStock] = await Promise.all([
          productService.list({ size: 1, active: true }),
          productService.list({ size: 1, active: true, lowStock: true }),
        ]);
        result.totalProducts = all.totalElements;
        result.lowStockCount = lowStock.totalElements;
      }
      if (hasPermission('CUSTOMER_READ')) {
        const customers = await customerService.list({ size: 1, active: true });
        result.totalCustomers = customers.totalElements;
      }
      setMetrics(result);
    }
    void load();
  }, [hasPermission]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Bem-vindo, {user?.name ?? 'Usuário'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Perfil: {user?.roles.join(', ')} · ERP Omnichannel v2.0
        </p>
      </div>

      {metrics && (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hasPermission('PRODUCT_READ') && (
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                <Package size={20} className="text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{metrics.totalProducts}</p>
              <p className="mt-1 text-sm text-slate-500">Produtos ativos</p>
            </div>
          )}

          {hasPermission('PRODUCT_READ') && (
            <div
              className={`rounded-lg border p-6 shadow-sm ${
                metrics.lowStockCount > 0
                  ? 'border-amber-200 bg-amber-50'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div
                className={`mb-4 flex h-10 w-10 items-center justify-center rounded-lg ${
                  metrics.lowStockCount > 0 ? 'bg-amber-100' : 'bg-slate-100'
                }`}
              >
                <AlertTriangle
                  size={20}
                  className={metrics.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-400'}
                />
              </div>
              <p
                className={`text-2xl font-bold ${
                  metrics.lowStockCount > 0 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {metrics.lowStockCount}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {metrics.lowStockCount === 1
                  ? 'Produto com estoque baixo'
                  : 'Produtos com estoque baixo'}
              </p>
            </div>
          )}

          {hasPermission('CUSTOMER_READ') && (
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-green-50">
                <Users size={20} className="text-green-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{metrics.totalCustomers}</p>
              <p className="mt-1 text-sm text-slate-500">Clientes ativos</p>
            </div>
          )}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-sm font-semibold text-slate-700">Módulos disponíveis</h2>
        <p className="text-sm text-slate-500">
          Use o menu lateral para navegar entre Usuários, Auditoria, Categorias, Fornecedores,
          Clientes, Produtos e Movimentações de Estoque.
        </p>
      </div>
    </div>
  );
}
