import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { stockMovementService } from '@/services/stockMovementService';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import type { ApiErrorResponse, PageResponse, StockMovement, StockMovementType } from '@/types/api';

const PAGE_SIZE = 20;

const TYPE_LABEL: Record<StockMovementType, string> = {
  ENTRADA: 'Entrada',
  SAIDA: 'Saída',
  AJUSTE: 'Ajuste',
};

const TYPE_CLASS: Record<StockMovementType, string> = {
  ENTRADA: 'bg-green-100 text-green-700',
  SAIDA: 'bg-red-100 text-red-700',
  AJUSTE: 'bg-blue-100 text-blue-700',
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function StockMovementPage() {
  const [data, setData] = useState<PageResponse<StockMovement> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [typeFilter, setTypeFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetch = useCallback(
    async (p: number, type: string, fromDate: string, toDate: string) => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string | number> = { page: p, size: PAGE_SIZE };
        if (type) params.type = type;
        if (fromDate) params.from = new Date(fromDate).toISOString();
        if (toDate) params.to = new Date(toDate + 'T23:59:59').toISOString();
        setData(
          await stockMovementService.list(
            params as Parameters<typeof stockMovementService.list>[0],
          ),
        );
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
    debounceRef.current = setTimeout(() => void fetch(page, typeFilter, from, to), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [page, typeFilter, from, to, fetch]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Movimentações de Estoque</h1>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os tipos</option>
          <option value="ENTRADA">Entrada</option>
          <option value="SAIDA">Saída</option>
          <option value="AJUSTE">Ajuste</option>
        </select>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">De:</label>
          <input
            type="date"
            value={from}
            onChange={(e) => { setFrom(e.target.value); setPage(0); }}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">Até:</label>
          <input
            type="date"
            value={to}
            onChange={(e) => { setTo(e.target.value); setPage(0); }}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-3 p-12">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={() => void fetch(page, typeFilter, from, to)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
            >
              <RefreshCw size={14} /> Tentar novamente
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Produto</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Tipo</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Qtd.</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Antes</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Depois</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Motivo</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.content.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Nenhuma movimentação encontrada.
                  </td>
                </tr>
              ) : (
                data?.content.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{m.product.name}</div>
                      <div className="font-mono text-xs text-slate-500">{m.product.sku}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_CLASS[m.type]}`}
                      >
                        {TYPE_LABEL[m.type]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">{m.quantity}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{m.previousStock}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{m.newStock}</td>
                    <td className="px-4 py-3 text-slate-600">{m.reason ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{fmtDate(m.createdAt)}</td>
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
            Página {data.page + 1} de {data.totalPages} · {data.totalElements} registros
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
