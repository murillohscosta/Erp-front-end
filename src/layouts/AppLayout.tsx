import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BarChart2, Boxes, Building2, LineChart, LogOut, Package, PieChart, Shield, ShoppingCart, Tag, TrendingUp, Users } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/cn';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-slate-700 text-white'
      : 'text-slate-300 hover:bg-slate-700 hover:text-white',
  );

export function AppLayout() {
  const { user, hasPermission, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      <aside className="flex w-60 flex-shrink-0 flex-col bg-slate-800">
        <div className="flex h-16 items-center border-b border-slate-700 px-4">
          <span className="text-lg font-bold text-white">ERP Omnichannel</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <NavLink to="/dashboard" className={navLinkClass}>
            <BarChart2 size={18} />
            Dashboard
          </NavLink>

          {hasPermission('USER_READ') && (
            <NavLink to="/users" className={navLinkClass}>
              <Users size={18} />
              Usuários
            </NavLink>
          )}

          {hasPermission('AUDIT_READ') && (
            <NavLink to="/audit" className={navLinkClass}>
              <Shield size={18} />
              Auditoria
            </NavLink>
          )}

          {(hasPermission('CATEGORY_READ') || hasPermission('SUPPLIER_READ') ||
            hasPermission('CUSTOMER_READ') || hasPermission('PRODUCT_READ') ||
            hasPermission('STOCK_MOVE')) && (
            <p className="mt-3 mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Inventário
            </p>
          )}

          {hasPermission('CATEGORY_READ') && (
            <NavLink to="/categories" className={navLinkClass}>
              <Tag size={18} />
              Categorias
            </NavLink>
          )}

          {hasPermission('SUPPLIER_READ') && (
            <NavLink to="/suppliers" className={navLinkClass}>
              <Building2 size={18} />
              Fornecedores
            </NavLink>
          )}

          {hasPermission('CUSTOMER_READ') && (
            <NavLink to="/customers" className={navLinkClass}>
              <Boxes size={18} />
              Clientes
            </NavLink>
          )}

          {hasPermission('PRODUCT_READ') && (
            <NavLink to="/products" className={navLinkClass}>
              <Package size={18} />
              Produtos
            </NavLink>
          )}

          {hasPermission('STOCK_MOVE') && (
            <NavLink to="/stock-movements" className={navLinkClass}>
              <TrendingUp size={18} />
              Movimentações
            </NavLink>
          )}

          {hasPermission('ORDER_READ') && (
            <>
              <p className="mt-3 mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Vendas
              </p>
              <NavLink to="/orders" className={navLinkClass}>
                <ShoppingCart size={18} />
                Pedidos
              </NavLink>
            </>
          )}

          {hasPermission('REPORT_READ') && (
            <>
              <p className="mt-3 mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Relatórios
              </p>
              <NavLink to="/reports" end className={navLinkClass}>
                <BarChart2 size={18} />
                Dashboard
              </NavLink>
              <NavLink to="/reports/sales" className={navLinkClass}>
                <LineChart size={18} />
                Vendas
              </NavLink>
              <NavLink to="/reports/inventory" className={navLinkClass}>
                <PieChart size={18} />
                Inventário
              </NavLink>
            </>
          )}
        </nav>

        <div className="border-t border-slate-700 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
          >
            <LogOut size={18} />
            Sair
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div />
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-slate-700">{user?.name}</span>
            <div className="flex gap-1">
              {user?.roles.map((role) => (
                <span
                  key={role}
                  className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
