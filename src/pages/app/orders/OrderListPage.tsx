import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Plus, RefreshCw } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { orderService } from '@/services/orderService';
import { customerService } from '@/services/customerService';
import { useAuthStore } from '@/store/authStore';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { Modal } from '@/components/ui/Modal';
import type { ApiErrorResponse, Customer, OrderStatus, OrderSummary, PageResponse } from '@/types/api';

const PAGE_SIZE = 20;

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const STATUS_STYLES: Record<OrderStatus, string> = {
  RASCUNHO: 'bg-slate-100 text-slate-600',
  CONFIRMADO: 'bg-blue-100 text-blue-700',
  FATURADO: 'bg-green-100 text-green-700',
  CANCELADO: 'bg-red-100 text-red-600',
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  RASCUNHO: 'Rascunho',
  CONFIRMADO: 'Confirmado',
  FATURADO: 'Faturado',
  CANCELADO: 'Cancelado',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

interface CreateFormValues {
  customerId: string;
  notes: string;
  discount: number;
}

export function OrderListPage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [data, setData] = useState<PageResponse<OrderSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [createModal, setCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const form = useForm<CreateFormValues>({
    defaultValues: { customerId: '', notes: '', discount: 0 },
  });

  const fetchOrders = useCallback(async (p: number, status: string, custId: string) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { page: p, size: PAGE_SIZE };
      if (status) params.status = status;
      if (custId) params.customerId = custId;
      setData(await orderService.list(params as Parameters<typeof orderService.list>[0]));
    } catch (err) {
      setError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void customerService.list({ active: true, size: 200 }).then((r) => setCustomers(r.content));
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(
      () => void fetchOrders(page, statusFilter, customerFilter),
      200,
    );
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [page, statusFilter, customerFilter, fetchOrders]);

  async function onCreateSubmit(values: CreateFormValues) {
    if (!values.customerId) {
      setFormError('Selecione um cliente.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const order = await orderService.create({
        customerId: values.customerId,
        notes: values.notes || undefined,
        discount: Number(values.discount) || undefined,
      });
      setCreateModal(false);
      navigate(`/orders/${order.id}`);
    } catch (err) {
      setFormError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setSaving(false);
    }
  }

  const { register, handleSubmit, formState: { errors } } = form;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Pedidos</h1>
        {hasPermission('ORDER_CREATE') && (
          <button
            onClick={() => { form.reset({ customerId: '', notes: '', discount: 0 }); setFormError(null); setCreateModal(true); }}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Novo Pedido
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os status</option>
          <option value="RASCUNHO">Rascunho</option>
          <option value="CONFIRMADO">Confirmado</option>
          <option value="FATURADO">Faturado</option>
          <option value="CANCELADO">Cancelado</option>
        </select>
        <select
          value={customerFilter}
          onChange={(e) => { setCustomerFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os clientes</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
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
              onClick={() => void fetchOrders(page, statusFilter, customerFilter)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
            >
              <RefreshCw size={14} /> Tentar novamente
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Número</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Cliente</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Total</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Data</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum pedido encontrado.
                  </td>
                </tr>
              ) : (
                data?.content.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-medium text-slate-700">{o.orderNumber}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{o.customer.name}</div>
                      <div className="text-xs text-slate-500">{o.customer.document}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[o.status]}`}>
                        {STATUS_LABELS[o.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">{BRL.format(o.total)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => navigate(`/orders/${o.id}`)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                        title="Ver detalhes"
                      >
                        <Eye size={14} />
                      </button>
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
            Página {data.page + 1} de {data.totalPages} · {data.totalElements} pedidos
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

      {createModal && (
        <Modal title="Novo Pedido" onClose={() => setCreateModal(false)} size="sm">
          <form onSubmit={handleSubmit(onCreateSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Cliente *</label>
              <select
                {...register('customerId', { required: true })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecione um cliente</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.document}</option>)}
              </select>
              {errors.customerId && <p className="mt-1 text-xs text-red-600">Cliente é obrigatório</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Desconto (R$)</label>
              <input
                {...register('discount', { min: 0 })}
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Observações</label>
              <textarea
                {...register('notes')}
                rows={3}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCreateModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Criando...' : 'Criar Pedido'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
