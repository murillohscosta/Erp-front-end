import { useCallback, useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { reportService } from '@/services/reportService';
import type { ApiErrorResponse, GroupBy, SalesReportDto } from '@/types/api';
import { friendlyErrorMessage } from '@/lib/errorMessages';

const fmt = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function today() {
  return new Date().toISOString().slice(0, 10);
}
function firstOfMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export function SalesReportPage() {
  const [startDate, setStartDate] = useState(firstOfMonth());
  const [endDate, setEndDate] = useState(today());
  const [groupBy, setGroupBy] = useState<GroupBy>('DAY');
  const [data, setData] = useState<SalesReportDto | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    reportService
      .getSalesReport({ startDate, endDate, groupBy })
      .then(setData)
      .catch((e) => setError(friendlyErrorMessage((e as ApiErrorResponse)?.code)))
      .finally(() => setLoading(false));
  }, [startDate, endDate, groupBy]);

  useEffect(() => { load(); }, [load]);

  const chartData = (data?.series ?? []).map((s) => ({
    period: s.period,
    Pedidos: s.orders,
    Faturados: s.invoicedOrders,
    Receita: s.revenue,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-800">Relatório de Vendas</h1>

      {/* Filtros */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Data início</label>
          <input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Data fim</label>
          <input
            type="date"
            value={endDate}
            min={startDate}
            max={today()}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Agrupar por</label>
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as GroupBy)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="DAY">Dia</option>
            <option value="WEEK">Semana</option>
            <option value="MONTH">Mês</option>
          </select>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading && <p className="text-sm text-slate-500">Carregando...</p>}

      {data && !loading && (
        <>
          {/* Resumo */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[
              { label: 'Total de pedidos', value: data.summary.totalOrders.toString() },
              { label: 'Faturados', value: data.summary.invoicedOrders.toString() },
              { label: 'Cancelados', value: data.summary.canceledOrders.toString() },
              { label: 'Receita', value: fmt(data.summary.totalRevenue) },
              { label: 'Ticket médio', value: fmt(data.summary.averageTicket) },
            ].map((m) => (
              <div key={m.label} className="rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{m.label}</p>
                <p className="mt-1 text-xl font-bold text-slate-800">{m.value}</p>
              </div>
            ))}
          </div>

          {/* Gráfico de pedidos */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">Pedidos por Período</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Bar dataKey="Pedidos" fill="#93c5fd" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Faturados" fill="#3b82f6" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Gráfico de receita */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">Receita por Período</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v: number) => `R$${(v / 1000).toFixed(0)}k`}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: number) => fmt(v)}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Bar dataKey="Receita" fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Tabela da série */}
          {chartData.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-3">
                <h2 className="text-sm font-semibold text-slate-700">Detalhe por Período</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium">Período</th>
                      <th className="px-4 py-2 text-right font-medium">Pedidos</th>
                      <th className="px-4 py-2 text-right font-medium">Faturados</th>
                      <th className="px-4 py-2 text-right font-medium">Receita</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.series.map((s) => (
                      <tr key={s.period} className="hover:bg-slate-50">
                        <td className="px-4 py-2 font-medium text-slate-700">{s.period}</td>
                        <td className="px-4 py-2 text-right text-slate-600">{s.orders}</td>
                        <td className="px-4 py-2 text-right text-slate-600">{s.invoicedOrders}</td>
                        <td className="px-4 py-2 text-right font-medium text-slate-700">{fmt(s.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
