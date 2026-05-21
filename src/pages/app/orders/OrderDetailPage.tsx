import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { orderService } from '@/services/orderService';
import { productService } from '@/services/productService';
import { useAuthStore } from '@/store/authStore';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { Modal } from '@/components/ui/Modal';
import type { ApiErrorResponse, Order, OrderItem, OrderStatus, Product } from '@/types/api';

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

function formatDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

interface AddItemValues {
  productId: string;
  quantity: number;
  unitPrice: number;
}

interface EditItemValues {
  quantity: number;
  unitPrice: number;
}

interface CancelValues {
  reason: string;
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [addItemModal, setAddItemModal] = useState(false);
  const [editItemModal, setEditItemModal] = useState<OrderItem | null>(null);
  const [cancelModal, setCancelModal] = useState(false);
  const [editNotesModal, setEditNotesModal] = useState(false);

  const addForm = useForm<AddItemValues>({ defaultValues: { productId: '', quantity: 1, unitPrice: 0 } });
  const editForm = useForm<EditItemValues>({ defaultValues: { quantity: 1, unitPrice: 0 } });
  const cancelForm = useForm<CancelValues>({ defaultValues: { reason: '' } });
  const notesForm = useForm<{ notes: string; discount: number }>({ defaultValues: { notes: '', discount: 0 } });

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      setOrder(await orderService.get(id));
    } catch (err) {
      setError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    void productService.list({ active: true, size: 200 }).then((r) => setProducts(r.content));
  }, []);

  const isEditable = order?.status === 'RASCUNHO';

  async function handleAddItem(values: AddItemValues) {
    if (!id) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const updated = await orderService.addItem(id, {
        productId: values.productId,
        quantity: Number(values.quantity),
        unitPrice: Number(values.unitPrice),
      });
      setOrder(updated);
      setAddItemModal(false);
      addForm.reset({ productId: '', quantity: 1, unitPrice: 0 });
    } catch (err) {
      setActionError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleEditItem(values: EditItemValues) {
    if (!id || !editItemModal) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const updated = await orderService.updateItem(id, editItemModal.id, {
        quantity: Number(values.quantity),
        unitPrice: Number(values.unitPrice),
      });
      setOrder(updated);
      setEditItemModal(null);
    } catch (err) {
      setActionError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRemoveItem(itemId: string) {
    if (!id || !confirm('Remover este item do pedido?')) return;
    setActionError(null);
    try {
      const updated = await orderService.removeItem(id, itemId);
      setOrder(updated);
    } catch (err) {
      setActionError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    }
  }

  async function handleConfirm() {
    if (!id || !confirm('Confirmar pedido? Não será possível adicionar ou remover itens após a confirmação.')) return;
    setActionLoading(true);
    setActionError(null);
    try {
      setOrder(await orderService.confirm(id));
    } catch (err) {
      setActionError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleInvoice() {
    if (!id || !confirm('Faturar pedido? O estoque dos produtos será baixado automaticamente.')) return;
    setActionLoading(true);
    setActionError(null);
    try {
      setOrder(await orderService.invoice(id));
    } catch (err) {
      setActionError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel(values: CancelValues) {
    if (!id) return;
    setActionLoading(true);
    setActionError(null);
    try {
      setOrder(await orderService.cancel(id, { reason: values.reason }));
      setCancelModal(false);
      cancelForm.reset();
    } catch (err) {
      setActionError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleEditNotes(values: { notes: string; discount: number }) {
    if (!id) return;
    setActionLoading(true);
    setActionError(null);
    try {
      setOrder(await orderService.update(id, {
        notes: values.notes || undefined,
        discount: Number(values.discount),
      }));
      setEditNotesModal(false);
    } catch (err) {
      setActionError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setActionLoading(false);
    }
  }

  function openEditNotes() {
    notesForm.reset({ notes: order?.notes ?? '', discount: order?.discount ?? 0 });
    setActionError(null);
    setEditNotesModal(true);
  }

  function openEditItem(item: OrderItem) {
    editForm.reset({ quantity: item.quantity, unitPrice: item.unitPrice });
    setActionError(null);
    setEditItemModal(item);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-20">
        <p className="text-red-600">{error ?? 'Pedido não encontrado.'}</p>
        <button onClick={() => navigate('/orders')} className="text-sm text-blue-600 hover:underline">
          Voltar à lista
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/orders')}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 font-mono">{order.orderNumber}</h1>
            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[order.status]}`}>
              {STATUS_LABELS[order.status]}
            </span>
          </div>
          <p className="text-sm text-slate-500">Criado em {formatDate(order.createdAt)}</p>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          {isEditable && hasPermission('ORDER_UPDATE') && (
            <button
              onClick={openEditNotes}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Editar
            </button>
          )}
          {order.status === 'RASCUNHO' && hasPermission('ORDER_UPDATE') && (
            <button
              onClick={handleConfirm}
              disabled={actionLoading || order.items.length === 0}
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              title={order.items.length === 0 ? 'Adicione ao menos um item' : undefined}
            >
              Confirmar
            </button>
          )}
          {order.status === 'CONFIRMADO' && hasPermission('ORDER_INVOICE') && (
            <button
              onClick={handleInvoice}
              disabled={actionLoading}
              className="rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              Faturar
            </button>
          )}
          {(order.status === 'RASCUNHO' || order.status === 'CONFIRMADO') && hasPermission('ORDER_CANCEL') && (
            <button
              onClick={() => { cancelForm.reset(); setActionError(null); setCancelModal(true); }}
              disabled={actionLoading}
              className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
            >
              Cancelar
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</div>
      )}

      {/* Info cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Cliente</p>
          <p className="mt-1 font-semibold text-slate-900">{order.customer.name}</p>
          <p className="text-sm text-slate-500">{order.customer.document}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Valores</p>
          <div className="mt-1 space-y-0.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="text-slate-700">{BRL.format(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Desconto</span>
              <span className="text-slate-700">- {BRL.format(order.discount)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1 font-semibold">
              <span className="text-slate-700">Total</span>
              <span className="text-slate-900">{BRL.format(order.total)}</span>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Observações</p>
          <p className="mt-1 text-sm text-slate-700">{order.notes || <span className="italic text-slate-400">Sem observações</span>}</p>
          {order.status === 'FATURADO' && (
            <p className="mt-2 text-xs text-slate-400">Faturado em {formatDate(order.invoicedAt)}</p>
          )}
          {order.status === 'CANCELADO' && (
            <>
              <p className="mt-2 text-xs text-slate-400">Cancelado em {formatDate(order.cancelledAt)}</p>
              {order.cancellationReason && (
                <p className="mt-0.5 text-xs text-red-500">Motivo: {order.cancellationReason}</p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Items table */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Itens do Pedido</h2>
          {isEditable && hasPermission('ORDER_UPDATE') && (
            <button
              onClick={() => { addForm.reset({ productId: '', quantity: 1, unitPrice: 0 }); setActionError(null); setAddItemModal(true); }}
              className="flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={14} />
              Adicionar Item
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Produto</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Qtd</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Preço Unit.</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Subtotal</th>
                {isEditable && hasPermission('ORDER_UPDATE') && (
                  <th className="px-4 py-3 text-right font-medium text-slate-600">Ações</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Nenhum item adicionado ainda.
                  </td>
                </tr>
              ) : (
                order.items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{item.product.name}</div>
                      <div className="font-mono text-xs text-slate-400">{item.product.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{item.quantity}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{BRL.format(item.unitPrice)}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">{BRL.format(item.subtotal)}</td>
                    {isEditable && hasPermission('ORDER_UPDATE') && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditItem(item)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => void handleRemoveItem(item.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add item modal */}
      {addItemModal && (
        <Modal title="Adicionar Item" onClose={() => setAddItemModal(false)} size="sm">
          <form onSubmit={addForm.handleSubmit(handleAddItem)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Produto *</label>
              <select
                {...addForm.register('productId', { required: true })}
                onChange={(e) => {
                  const product = products.find((p) => p.id === e.target.value);
                  if (product) addForm.setValue('unitPrice', product.salePrice);
                  addForm.setValue('productId', e.target.value);
                }}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecione um produto</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku}) — estoque: {p.currentStock}</option>
                ))}
              </select>
              {addForm.formState.errors.productId && (
                <p className="mt-1 text-xs text-red-600">Produto é obrigatório</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Quantidade *</label>
                <input
                  {...addForm.register('quantity', { required: true, min: 0.001 })}
                  type="number"
                  step="0.001"
                  min="0.001"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Preço Unit. *</label>
                <input
                  {...addForm.register('unitPrice', { required: true, min: 0 })}
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {actionError && <p className="text-sm text-red-600">{actionError}</p>}

            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setAddItemModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancelar
              </button>
              <button type="submit" disabled={actionLoading}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {actionLoading ? 'Adicionando...' : 'Adicionar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit item modal */}
      {editItemModal && (
        <Modal title="Editar Item" onClose={() => setEditItemModal(null)} size="sm">
          <p className="mb-4 text-sm font-medium text-slate-700">{editItemModal.product.name}</p>
          <form onSubmit={editForm.handleSubmit(handleEditItem)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Quantidade *</label>
                <input
                  {...editForm.register('quantity', { required: true, min: 0.001 })}
                  type="number"
                  step="0.001"
                  min="0.001"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Preço Unit. *</label>
                <input
                  {...editForm.register('unitPrice', { required: true, min: 0 })}
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {actionError && <p className="text-sm text-red-600">{actionError}</p>}

            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setEditItemModal(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancelar
              </button>
              <button type="submit" disabled={actionLoading}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {actionLoading ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel modal */}
      {cancelModal && (
        <Modal title="Cancelar Pedido" onClose={() => setCancelModal(false)} size="sm">
          <p className="mb-4 text-sm text-slate-600">
            Informe o motivo do cancelamento. Esta ação não pode ser desfeita.
          </p>
          <form onSubmit={cancelForm.handleSubmit(handleCancel)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Motivo *</label>
              <textarea
                {...cancelForm.register('reason', { required: true })}
                rows={3}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {cancelForm.formState.errors.reason && (
                <p className="mt-1 text-xs text-red-600">Motivo é obrigatório</p>
              )}
            </div>

            {actionError && <p className="text-sm text-red-600">{actionError}</p>}

            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setCancelModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Voltar
              </button>
              <button type="submit" disabled={actionLoading}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
                {actionLoading ? 'Cancelando...' : 'Confirmar Cancelamento'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit notes/discount modal */}
      {editNotesModal && (
        <Modal title="Editar Pedido" onClose={() => setEditNotesModal(false)} size="sm">
          <form onSubmit={notesForm.handleSubmit(handleEditNotes)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Desconto (R$)</label>
              <input
                {...notesForm.register('discount', { min: 0 })}
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Observações</label>
              <textarea
                {...notesForm.register('notes')}
                rows={3}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {actionError && <p className="text-sm text-red-600">{actionError}</p>}

            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setEditNotesModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancelar
              </button>
              <button type="submit" disabled={actionLoading}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {actionLoading ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
