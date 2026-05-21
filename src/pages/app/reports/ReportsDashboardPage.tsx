import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { reportService } from '@/services/reportService';
import type { ApiErrorResponse, DashboardDto } from '@/types/api';
import { friendlyErrorMessage } from '@/lib/errorMessages';

const fmt = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function MetricCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

export function ReportsDashboardPage() {
  const [data, setData] = useState<DashboardDto | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportService
      .getDashboard()
      .then(setData)
      .catch((e) => setError(friendlyErrorMessage((e as ApiErrorResponse)?.code)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return null;

  const statusData = [
    { status: 'Rascunho', total: data.orders.byStatus.RASCUNHO ?? 0 },
    { status: 'Confirmado', total: data.orders.byStatus.CONFIRMADO ?? 0 },
    { status: 'Faturado', total: data.orders.byStatus.FATURADO ?? 0 },
    { status: 'Cancelado', total: data.orders.byStatus.CANCELADO ?? 0 },
  ];

  const revenueGrowth =
    data.revenue.lastMonth > 0
      ? (((data.revenue.thisMonth - data.revenue.lastMonth) / data.revenue.lastMonth) * 100).toFixed(1)
      : null;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-800">Dashboard Analítico</h1>

      {/* Métricas principais */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="Receita do mês"
          value={fmt(data.revenue.thisMonth)}
          sub={revenueGrowth != null ? `${revenueGrowth}% vs mês anterior` : undefined}
        />
        <MetricCard label="Ticket médio" value={fmt(data.averageTicket)} />
        <MetricCard
          label="Pedidos este mês"
          value={data.orders.thisMonth.toString()}
          sub={`${data.orders.total} total`}
        />
        <MetricCard
          label="Receita total"
          value={fmt(data.revenue.total)}
          sub={`Mês anterior: ${fmt(data.revenue.lastMonth)}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <MetricCard
          label="Produtos ativos"
          value={data.inventory.totalProducts.toString()}
          sub={`${data.inventory.lowStockCount} com estoque baixo`}
        />
        <MetricCard
          label="Valor em estoque"
          value={fmt(data.inventory.totalValue)}
        />
        <MetricCard
          label="Clientes ativos"
          value={data.customers.total.toString()}
          sub={`${data.customers.newThisMonth} novos este mês`}
        />
      </div>

      {/* Gráfico de pedidos por status */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">Pedidos por Status</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={statusData} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}
              cursor={{ fill: '#f1f5f9' }}
            />
            <Bar dataKey="total" name="Pedidos" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Top produtos */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Top 5 Produtos (Receita)</h2>
          {data.topProducts.length === 0 ? (
            <p className="text-sm text-slate-400">Sem dados</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="pb-2 font-medium">Produto</th>
                  <th className="pb-2 text-right font-medium">Qtd</th>
                  <th className="pb-2 text-right font-medium">Receita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.topProducts.map((p) => (
                  <tr key={p.productId}>
                    <td className="py-2">
                      <p className="font-medium text-slate-700">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.sku}</p>
                    </td>
                    <td className="py-2 text-right text-slate-600">{p.totalUnitsSold}</td>
                    <td className="py-2 text-right font-medium text-slate-700">{fmt(p.totalRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Top clientes */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Top 5 Clientes (Gasto)</h2>
          {data.topCustomers.length === 0 ? (
            <p className="text-sm text-slate-400">Sem dados</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="pb-2 font-medium">Cliente</th>
                  <th className="pb-2 text-right font-medium">Pedidos</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.topCustomers.map((c) => (
                  <tr key={c.customerId}>
                    <td className="py-2">
                      <p className="font-medium text-slate-700">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.document}</p>
                    </td>
                    <td className="py-2 text-right text-slate-600">{c.totalOrders}</td>
                    <td className="py-2 text-right font-medium text-slate-700">{fmt(c.totalSpent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
