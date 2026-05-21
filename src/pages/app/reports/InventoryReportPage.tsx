import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { reportService } from '@/services/reportService';
import type { ApiErrorResponse, InventoryReportDto } from '@/types/api';
import { friendlyErrorMessage } from '@/lib/errorMessages';

const fmt = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const fmtNum = (n: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });

export function InventoryReportPage() {
  const [data, setData] = useState<InventoryReportDto | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportService
      .getInventoryReport()
      .then(setData)
      .catch((e) => setError(friendlyErrorMessage((e as ApiErrorResponse)?.code)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return null;

  const categoryChart = data.stockByCategory.slice(0, 10).map((c) => ({
    name: c.categoryName,
    Valor: c.totalValue,
    Produtos: c.productCount,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-800">Relatório de Inventário</h1>

      {/* Resumo */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: 'Total de produtos', value: data.summary.totalProducts.toString() },
          { label: 'Produtos ativos', value: data.summary.activeProducts.toString() },
          { label: 'Estoque baixo', value: data.summary.lowStockCount.toString() },
          { label: 'Sem estoque', value: data.summary.outOfStockCount.toString() },
          { label: 'Valor total', value: fmt(data.summary.totalValue) },
        ].map((m) => (
          <div key={m.label} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{m.label}</p>
            <p className="mt-1 text-xl font-bold text-slate-800">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Gráfico por categoria */}
      {categoryChart.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Valor em Estoque por Categoria</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={categoryChart} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis
                type="number"
                tickFormatter={(v: number) => `R$${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(v: number) => fmt(v)}
                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}
                cursor={{ fill: '#f1f5f9' }}
              />
              <Bar dataKey="Valor" name="Valor (R$)" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Produtos com estoque baixo */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-700">Produtos com Estoque Baixo</h2>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
            {data.lowStockProducts.length} produto{data.lowStockProducts.length !== 1 ? 's' : ''}
          </span>
        </div>
        {data.lowStockProducts.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-400">Nenhum produto com estoque baixo.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Produto</th>
                  <th className="px-4 py-2 text-left font-medium">Categoria</th>
                  <th className="px-4 py-2 text-left font-medium">Fornecedor</th>
                  <th className="px-4 py-2 text-right font-medium">Estoque atual</th>
                  <th className="px-4 py-2 text-right font-medium">Estoque mín.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.lowStockProducts.map((p) => (
                  <tr key={p.productId} className="hover:bg-slate-50">
                    <td className="px-4 py-2">
                      <p className="font-medium text-slate-700">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.sku}</p>
                    </td>
                    <td className="px-4 py-2 text-slate-600">{p.categoryName ?? '—'}</td>
                    <td className="px-4 py-2 text-slate-600">{p.supplierName ?? '—'}</td>
                    <td className="px-4 py-2 text-right">
                      <span
                        className={
                          p.currentStock === 0
                            ? 'font-semibold text-red-600'
                            : 'font-semibold text-amber-600'
                        }
                      >
                        {fmtNum(p.currentStock)}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right text-slate-600">{fmtNum(p.minStock)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tabela por categoria */}
      {data.stockByCategory.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-700">Estoque por Categoria</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Categoria</th>
                  <th className="px-4 py-2 text-right font-medium">Produtos</th>
                  <th className="px-4 py-2 text-right font-medium">Valor em estoque</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.stockByCategory.map((c) => (
                  <tr key={c.categoryName} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-medium text-slate-700">{c.categoryName}</td>
                    <td className="px-4 py-2 text-right text-slate-600">{c.productCount}</td>
                    <td className="px-4 py-2 text-right font-medium text-slate-700">{fmt(c.totalValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
