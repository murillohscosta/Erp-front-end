import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { customerService } from '@/services/customerService';
import { useAuthStore } from '@/store/authStore';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { Modal } from '@/components/ui/Modal';
import type { ApiErrorResponse, Customer, PageResponse } from '@/types/api';

const PAGE_SIZE = 20;

interface FormValues {
  name: string;
  documentType: 'CPF' | 'CNPJ';
  document: string;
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

export function CustomerListPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [data, setData] = useState<PageResponse<Customer> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; customer?: Customer } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    defaultValues: { documentType: 'CPF' },
  });

  const fetch = useCallback(async (p: number, q: string, docType: string, active: string) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean> = { page: p, size: PAGE_SIZE };
      if (q) params.search = q;
      if (docType) params.documentType = docType;
      if (active !== '') params.active = active === 'true';
      setData(await customerService.list(params as Parameters<typeof customerService.list>[0]));
    } catch (err) {
      setError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(
      () => void fetch(page, search, docTypeFilter, activeFilter),
      300,
    );
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [page, search, docTypeFilter, activeFilter, fetch]);

  function openCreate() {
    reset({ name: '', documentType: 'CPF', document: '', email: '', phone: '', active: true,
      street: '', addressNumber: '', complement: '', district: '', city: '', state: '', zipCode: '' });
    setFormError(null);
    setModal({ mode: 'create' });
  }

  function openEdit(customer: Customer) {
    reset({
      name: customer.name,
      documentType: customer.documentType,
      document: customer.document,
      email: customer.email ?? '',
      phone: customer.phone ?? '',
      active: customer.active,
      street: customer.address?.street ?? '',
      addressNumber: customer.address?.number ?? '',
      complement: customer.address?.complement ?? '',
      district: customer.address?.district ?? '',
      city: customer.address?.city ?? '',
      state: customer.address?.state ?? '',
      zipCode: customer.address?.zipCode ?? '',
    });
    setFormError(null);
    setModal({ mode: 'edit', customer });
  }

  async function onSubmit(values: FormValues) {
    setSaving(true);
    setFormError(null);
    try {
      const address = buildAddress(values);
      if (modal?.mode === 'create') {
        await customerService.create({
          name: values.name,
          documentType: values.documentType,
          document: values.document,
          email: values.email || undefined,
          phone: values.phone || undefined,
          address,
        });
      } else if (modal?.customer) {
        await customerService.update(modal.customer.id, {
          name: values.name,
          email: values.email || undefined,
          phone: values.phone || undefined,
          active: values.active,
          address,
        });
      }
      setModal(null);
      void fetch(page, search, docTypeFilter, activeFilter);
    } catch (err) {
      setFormError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(customer: Customer) {
    if (!confirm(`Desativar o cliente "${customer.name}"?`)) return;
    try {
      await customerService.delete(customer.id);
      void fetch(page, search, docTypeFilter, activeFilter);
    } catch (err) {
      alert(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Clientes</h1>
        {hasPermission('CUSTOMER_CREATE') && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Novo Cliente
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Buscar por nome ou documento..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={docTypeFilter}
          onChange={(e) => { setDocTypeFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os tipos</option>
          <option value="CPF">CPF</option>
          <option value="CNPJ">CNPJ</option>
        </select>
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
              onClick={() => void fetch(page, search, docTypeFilter, activeFilter)}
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
                <th className="px-4 py-3 text-left font-medium text-slate-600">Tipo</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Documento</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Email</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum cliente encontrado.
                  </td>
                </tr>
              ) : (
                data?.content.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="px-4 py-3 text-slate-600">{c.documentType}</td>
                    <td className="px-4 py-3 text-slate-600">{c.document}</td>
                    <td className="px-4 py-3 text-slate-600">{c.email ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          c.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {hasPermission('CUSTOMER_UPDATE') && (
                          <button
                            onClick={() => openEdit(c)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Editar"
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {hasPermission('CUSTOMER_DELETE') && c.active && (
                          <button
                            onClick={() => void handleDelete(c)}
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
            Página {data.page + 1} de {data.totalPages} · {data.totalElements} clientes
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
          title={modal.mode === 'create' ? 'Novo Cliente' : 'Editar Cliente'}
          onClose={() => setModal(null)}
          size="lg"
        >
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Nome *</label>
                <input
                  {...register('name', { required: 'Nome é obrigatório' })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Tipo de Documento *</label>
                <select
                  {...register('documentType', { required: true })}
                  disabled={modal.mode === 'edit'}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                >
                  <option value="CPF">CPF</option>
                  <option value="CNPJ">CNPJ</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Documento *</label>
                <input
                  {...register('document', { required: 'Documento é obrigatório' })}
                  disabled={modal.mode === 'edit'}
                  placeholder="000.000.000-00 ou 00.000.000/0000-00"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                />
                {errors.document && <p className="mt-1 text-xs text-red-600">{errors.document.message}</p>}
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
