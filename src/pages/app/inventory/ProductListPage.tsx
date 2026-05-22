import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowDownUp, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { productService } from '@/services/productService';
import { categoryService } from '@/services/categoryService';
import { supplierService } from '@/services/supplierService';
import { stockMovementService } from '@/services/stockMovementService';
import { useAuthStore } from '@/store/authStore';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { Modal } from '@/components/ui/Modal';
import type {
  ApiErrorResponse,
  Category,
  PageResponse,
  Product,
  StockMovementType,
  Supplier,
} from '@/types/api';

const PAGE_SIZE = 20;

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

interface ProductFormValues {
  sku: string;
  name: string;
  description: string;
  unit: string;
  costPrice: number;
  salePrice: number;
  minimumStock: number;
  active: boolean;
  categoryId: string;
  supplierId: string;
}

interface MovementFormValues {
  type: StockMovementType;
  quantity: number;
  reason: string;
  referenceDocument: string;
}

export function ProductListPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [data, setData] = useState<PageResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState('');

  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');

  const [productModal, setProductModal] = useState<{
    mode: 'create' | 'edit';
    product?: Product;
  } | null>(null);
  const [movementModal, setMovementModal] = useState<Product | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const productForm = useForm<ProductFormValues>({
    defaultValues: { unit: 'UN', costPrice: 0, salePrice: 0, minimumStock: 0, active: true },
  });
  const movementForm = useForm<MovementFormValues>({
    defaultValues: { type: 'ENTRADA', quantity: 1 },
  });

  const fetchProducts = useCallback(
    async (p: number, q: string, active: string, lowStock: string, catId: string, supId: string) => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string | number | boolean> = { page: p, size: PAGE_SIZE };
        if (q) params.search = q;
        if (active !== '') params.active = active === 'true';
        if (lowStock !== '') params.lowStock = lowStock === 'true';
        if (catId) params.categoryId = catId;
        if (supId) params.supplierId = supId;
        setData(await productService.list(params as Parameters<typeof productService.list>[0]));
      } catch (err) {
        setError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void categoryService.list({ active: true, size: 200 }).then((r) => setCategories(r.content));
    void supplierService.list({ active: true, size: 200 }).then((r) => setSuppliers(r.content));
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(
      () => void fetchProducts(page, search, activeFilter, lowStockFilter, categoryFilter, supplierFilter),
      300,
    );
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [page, search, activeFilter, lowStockFilter, categoryFilter, supplierFilter, fetchProducts]);

  function openCreate() {
    productForm.reset({ sku: '', name: '', description: '', unit: 'UN', costPrice: 0, salePrice: 0,
      minimumStock: 0, active: true, categoryId: '', supplierId: '' });
    setFormError(null);
    setProductModal({ mode: 'create' });
  }

  function openEdit(product: Product) {
    productForm.reset({
      sku: product.sku,
      name: product.name,
      description: product.description ?? '',
      unit: product.unit,
      costPrice: product.costPrice,
      salePrice: product.salePrice,
      minimumStock: product.minimumStock,
      active: product.active,
      categoryId: product.category?.id ?? '',
      supplierId: product.supplier?.id ?? '',
    });
    setFormError(null);
    setProductModal({ mode: 'edit', product });
  }

  async function onProductSubmit(values: ProductFormValues) {
    setSaving(true);
    setFormError(null);
    try {
      if (productModal?.mode === 'create') {
        await productService.create({
          sku: values.sku,
          name: values.name,
          description: values.description || undefined,
          unit: values.unit,
          costPrice: Number(values.costPrice),
          salePrice: Number(values.salePrice),
          minimumStock: Number(values.minimumStock),
          categoryId: values.categoryId || undefined,
          supplierId: values.supplierId || undefined,
        });
      } else if (productModal?.product) {
        await productService.update(productModal.product.id, {
          sku: values.sku,
          name: values.name,
          description: values.description || undefined,
          unit: values.unit,
          costPrice: Number(values.costPrice),
          salePrice: Number(values.salePrice),
          minimumStock: Number(values.minimumStock),
          active: values.active,
          categoryId: values.categoryId || undefined,
          supplierId: values.supplierId || undefined,
        });
      }
      setProductModal(null);
      void fetchProducts(page, search, activeFilter, lowStockFilter, categoryFilter, supplierFilter);
    } catch (err) {
      setFormError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setSaving(false);
    }
  }

  function openMovement(product: Product) {
    movementForm.reset({ type: 'ENTRADA', quantity: 1, reason: '', referenceDocument: '' });
    setFormError(null);
    setMovementModal(product);
  }

  async function onMovementSubmit(values: MovementFormValues) {
    if (!movementModal) return;
    setSaving(true);
    setFormError(null);
    try {
      await stockMovementService.create({
        productId: movementModal.id,
        type: values.type,
        quantity: Number(values.quantity),
        reason: values.reason || undefined,
        referenceDocument: values.referenceDocument || undefined,
      });
      setMovementModal(null);
      void fetchProducts(page, search, activeFilter, lowStockFilter, categoryFilter, supplierFilter);
    } catch (err) {
      setFormError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    if (!confirm(`Desativar o produto "${product.name}"?`)) return;
    try {
      await productService.delete(product.id);
      void fetchProducts(page, search, activeFilter, lowStockFilter, categoryFilter, supplierFilter);
    } catch (err) {
      alert(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    }
  }

  const { register: regP, handleSubmit: hP, formState: { errors: eP } } = productForm;
  const { register: regM, handleSubmit: hM, formState: { errors: eM } } = movementForm;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Produtos</h1>
        {hasPermission('PRODUCT_CREATE') && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Novo Produto
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Buscar por nome ou SKU..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="w-56 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={supplierFilter}
          onChange={(e) => { setSupplierFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os fornecedores</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}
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
        <select
          value={lowStockFilter}
          onChange={(e) => { setLowStockFilter(e.target.value); setPage(0); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Estoque normal e baixo</option>
          <option value="true">Estoque baixo</option>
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
              onClick={() => void fetchProducts(page, search, activeFilter, lowStockFilter, categoryFilter, supplierFilter)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
            >
              <RefreshCw size={14} /> Tentar novamente
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">SKU</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Nome</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Categoria</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Preço Venda</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Estoque</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.content.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Nenhum produto encontrado.
                  </td>
                </tr>
              ) : (
                data?.content.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-slate-700">{p.sku}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{p.name}</div>
                      {p.supplier && (
                        <div className="text-xs text-slate-500">{p.supplier.companyName}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.category?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{BRL.format(p.salePrice)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {p.lowStock && (
                          <span title="Estoque baixo">
                            <AlertTriangle size={14} className="text-amber-500" />
                          </span>
                        )}
                        <span className={p.lowStock ? 'font-semibold text-amber-600' : 'text-slate-700'}>
                          {p.currentStock} {p.unit}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          p.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {p.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {hasPermission('STOCK_MOVE') && p.active && (
                          <button
                            onClick={() => openMovement(p)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                            title="Movimentar estoque"
                          >
                            <ArrowDownUp size={14} />
                          </button>
                        )}
                        {hasPermission('PRODUCT_UPDATE') && (
                          <button
                            onClick={() => openEdit(p)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Editar"
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {hasPermission('PRODUCT_DELETE') && p.active && (
                          <button
                            onClick={() => void handleDelete(p)}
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
            Página {data.page + 1} de {data.totalPages} · {data.totalElements} produtos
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

      {/* Product create/edit modal */}
      {productModal && (
        <Modal
          title={productModal.mode === 'create' ? 'Novo Produto' : 'Editar Produto'}
          onClose={() => setProductModal(null)}
          size="lg"
        >
          <form onSubmit={hP(onProductSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">SKU *</label>
                <input
                  {...regP('sku', { required: 'SKU é obrigatório' })}
                  disabled={productModal.mode === 'edit'}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                />
                {eP.sku && <p className="mt-1 text-xs text-red-600">{eP.sku.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Unidade *</label>
                <input
                  {...regP('unit', { required: 'Unidade é obrigatória' })}
                  placeholder="UN, KG, L, CX..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {eP.unit && <p className="mt-1 text-xs text-red-600">{eP.unit.message}</p>}
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Nome *</label>
                <input
                  {...regP('name', { required: 'Nome é obrigatório' })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {eP.name && <p className="mt-1 text-xs text-red-600">{eP.name.message}</p>}
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Descrição</label>
                <textarea
                  {...regP('description')}
                  rows={2}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Preço de Custo *</label>
                <input
                  {...regP('costPrice', { required: true, min: 0 })}
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Preço de Venda *</label>
                <input
                  {...regP('salePrice', { required: true, min: 0 })}
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Estoque Mínimo *</label>
                <input
                  {...regP('minimumStock', { required: true, min: 0 })}
                  type="number"
                  step="0.001"
                  min="0"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Categoria</label>
                <select
                  {...regP('categoryId')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sem categoria</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Fornecedor</label>
                <select
                  {...regP('supplierId')}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sem fornecedor</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}
                </select>
              </div>
            </div>

            {productModal.mode === 'edit' && (
              <div className="flex items-center gap-2">
                <input type="checkbox" id="active" {...regP('active')} />
                <label htmlFor="active" className="text-sm text-slate-700">Ativo</label>
              </div>
            )}

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setProductModal(null)}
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

      {/* Stock movement modal */}
      {movementModal && (
        <Modal
          title={`Movimentar Estoque — ${movementModal.name}`}
          onClose={() => setMovementModal(null)}
          size="sm"
        >
          <div className="mb-4 rounded-md bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Estoque atual:{' '}
            <strong className="text-slate-900">
              {movementModal.currentStock} {movementModal.unit}
            </strong>
          </div>
          <form onSubmit={hM(onMovementSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tipo *</label>
              <select
                {...regM('type', { required: true })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ENTRADA">Entrada</option>
                <option value="SAIDA">Saída</option>
                <option value="AJUSTE">Ajuste</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Quantidade *</label>
              <input
                {...regM('quantity', { required: true, min: 0.001 })}
                type="number"
                step="0.001"
                min="0.001"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {eM.quantity && <p className="mt-1 text-xs text-red-600">Quantidade mínima: 0,001</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Motivo</label>
              <input
                {...regM('reason')}
                placeholder="Ex: Compra NF 1234"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Documento de Referência</label>
              <input
                {...regM('referenceDocument')}
                placeholder="Ex: NF-e 000.001"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setMovementModal(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Registrando...' : 'Registrar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
