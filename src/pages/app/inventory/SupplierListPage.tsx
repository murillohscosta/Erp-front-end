import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { supplierService } from '@/services/supplierService';
import { useAuthStore } from '@/store/authStore';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { Modal } from '@/components/ui/Modal';
import type { ApiErrorResponse, PageResponse, Supplier } from '@/types/api';

const PAGE_SIZE = 20;

interface FormValues {
  companyName: string;
  tradeName: string;
  cnpj: string;
  email: string;
  phone: string;
  active: boolean;
  street: string;
  addressNumber: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  zipCode: string;
}

function buildAddress(v: FormValues) {
  const addr = {
    street: v.street || undefined,
    number: v.addressNumber || undefined,
    complement: v.complement || undefined,
    district: v.district || undefined,
    city: v.city || undefined,
    state: v.state || undefined,
    zipCode: v.zipCode || undefined,
  };
  return Object.values(addr).some(Boolean) ? addr : undefined;
}

export function SupplierListPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [data, setData] = useState<PageResponse<Supplier> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; supplier?: Supplier } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>();

  const fetch = useCallback(async (p: number, q: string, active: string) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean> = { page: p, size: PAGE_SIZE };
      if (q) params.search = q;
      if (active !== '') params.active = active === 'true';
      setData(await supplierService.list(params as Parameters<typeof supplierService.list>[0]));
    } catch (err) {
      setError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void fetch(page, search, activeFilter), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [page, search, activeFilter, fetch]);

  function openCreate() {
    reset({ companyName: '', tradeName: '', cnpj: '', email: '', phone: '', active: true,
      street: '', addressNumber: '', complement: '', district: '', city: '', state: '', zipCode: '' });
    setFormError(null);
    setModal({ mode: 'create' });
  }

  function openEdit(supplier: Supplier) {
    reset({
      companyName: supplier.companyName,
      tradeName: supplier.tradeName ?? '',
      cnpj: supplier.cnpj,
      email: supplier.email ?? '',
      phone: supplier.phone ?? '',
      active: supplier.active,
      street: supplier.address?.street ?? '',
      addressNumber: supplier.address?.number ?? '',
      complement: supplier.address?.complement ?? '',
      district: supplier.address?.district ?? '',
      city: supplier.address?.city ?? '',
      state: supplier.address?.state ?? '',
      zipCode: supplier.address?.zipCode ?? '',
    });
    setFormError(null);
    setModal({ mode: 'edit', supplier });
  }

  async function onSubmit(values: FormValues) {
    setSaving(true);
    setFormError(null);
    try {
      const address = buildAddress(values);
      if (modal?.mode === 'create') {
        await supplierService.create({
          companyName: values.companyName,
          tradeName: values.tradeName || undefined,
          cnpj: values.cnpj,
          email: values.email || undefined,
          phone: values.phone || undefined,
          address,
        });
      } else if (modal?.supplier) {
        await supplierService.update(modal.supplier.id, {
          companyName: values.companyName,
          tradeName: values.tradeName || undefined,
          email: values.email || undefined,
          phone: values.phone || undefined,
          active: values.active,
          address,
        });
      }
      setModal(null);
      void fetch(page, search, activeFilter);
    } catch (err) {
      setFormError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(supplier: Supplier) {
    if (!confirm(`Desativar o fornecedor "${supplier.companyName}"?`)) return;
    try {
      await supplierService.delete(supplier.id);
      void fetch(page, search, activeFilter);
    } catch (err) {
      alert(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Fornecedores</h1>
        {hasPermission('SUPPLIER_CREATE') && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Novo Fornecedor
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Buscar por nome ou CNPJ..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={activeFilter}
          onChange={(e) => { setActiveFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os status</option>
          <option value="true">Ativos</option>
          <option value="false">Inativos</option>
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
              onClick={() => void fetch(page, search, activeFilter)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
            >
              <RefreshCw size={14} /> Tentar novamente
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Razão Social</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Nome Fantasia</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">CNPJ</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Email</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum fornecedor encontrado.
                  </td>
                </tr>
              ) : (
                data?.content.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{s.companyName}</td>
                    <td className="px-4 py-3 text-slate-600">{s.tradeName ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{s.cnpj}</td>
                    <td className="px-4 py-3 text-slate-600">{s.email ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          s.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {s.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {hasPermission('SUPPLIER_UPDATE') && (
                          <button
                            onClick={() => openEdit(s)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Editar"
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {hasPermission('SUPPLIER_DELETE') && s.active && (
                          <button
                            onClick={() => void handleDelete(s)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-red-600"
                            title="Desativar"
                          >
                            <Trash2 size={14} />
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
            Página {data.page + 1} de {data.totalPages} · {data.totalElements} fornecedores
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

      {modal && (
        <Modal
          title={modal.mode === 'create' ? 'Novo Fornecedor' : 'Editar Fornecedor'}
          onClose={() => setModal(null)}
          size="lg"
        >
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Razão Social *</label>
                <input
                  {...register('companyName', { required: 'Razão Social é obrigatória' })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.companyName && <p className="mt-1 text-xs text-red-600">{errors.companyName.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Nome Fantasia</label>
                <input
                  {...register('tradeName')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  CNPJ * {modal.mode === 'create' ? '(XX.XXX.XXX/XXXX-XX)' : ''}
                </label>
                <input
                  {...register('cnpj', { required: 'CNPJ é obrigatório' })}
                  disabled={modal.mode === 'edit'}
                  placeholder="00.000.000/0000-00"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                />
                {errors.cnpj && <p className="mt-1 text-xs text-red-600">{errors.cnpj.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                <input
                  {...register('email')}
                  type="email"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Telefone</label>
                <input
                  {...register('phone')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Endereço</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Logradouro</label>
                <input
                  {...register('street')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Número</label>
                <input
                  {...register('addressNumber')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Complemento</label>
                <input
                  {...register('complement')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Bairro</label>
                <input
                  {...register('district')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Cidade</label>
                <input
                  {...register('city')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">UF</label>
                <input
                  {...register('state')}
                  maxLength={2}
                  placeholder="SP"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">CEP</label>
                <input
                  {...register('zipCode')}
                  placeholder="00000-000"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {modal.mode === 'edit' && (
              <div className="flex items-center gap-2">
                <input type="checkbox" id="active" {...register('active')} />
                <label htmlFor="active" className="text-sm text-slate-700">Ativo</label>
              </div>
            )}

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
