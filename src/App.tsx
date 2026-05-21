import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { AppLayout } from '@/layouts/AppLayout';
import { PrivateRoute } from '@/components/guards/PrivateRoute';
import { PermissionRoute } from '@/components/guards/PermissionRoute';
import { LoginPage } from '@/pages/auth/LoginPage';
import { DashboardPage } from '@/pages/app/DashboardPage';
import { UserListPage } from '@/pages/app/users/UserListPage';
import { UserFormPage } from '@/pages/app/users/UserFormPage';
import { AuditLogPage } from '@/pages/app/AuditLogPage';
import { CategoryListPage } from '@/pages/app/inventory/CategoryListPage';
import { SupplierListPage } from '@/pages/app/inventory/SupplierListPage';
import { CustomerListPage } from '@/pages/app/inventory/CustomerListPage';
import { ProductListPage } from '@/pages/app/inventory/ProductListPage';
import { StockMovementPage } from '@/pages/app/inventory/StockMovementPage';
import { OrderListPage } from '@/pages/app/orders/OrderListPage';
import { OrderDetailPage } from '@/pages/app/orders/OrderDetailPage';
import { ReportsDashboardPage } from '@/pages/app/reports/ReportsDashboardPage';
import { SalesReportPage } from '@/pages/app/reports/SalesReportPage';
import { InventoryReportPage } from '@/pages/app/reports/InventoryReportPage';
import { useAuth } from '@/hooks/useAuth';

function AppBootstrap() {
  useAuth();
  return null;
}

const App = (): JSX.Element => {
  return (
    <>
      <AppBootstrap />
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<PrivateRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route element={<PermissionRoute permission="USER_READ" />}>
              <Route path="/users" element={<UserListPage />} />
            </Route>
            <Route element={<PermissionRoute permission="USER_CREATE" />}>
              <Route path="/users/new" element={<UserFormPage />} />
            </Route>
            <Route element={<PermissionRoute permission="USER_UPDATE" />}>
              <Route path="/users/:id/edit" element={<UserFormPage />} />
            </Route>

            <Route element={<PermissionRoute permission="AUDIT_READ" />}>
              <Route path="/audit" element={<AuditLogPage />} />
            </Route>

            <Route element={<PermissionRoute permission="CATEGORY_READ" />}>
              <Route path="/categories" element={<CategoryListPage />} />
            </Route>

            <Route element={<PermissionRoute permission="SUPPLIER_READ" />}>
              <Route path="/suppliers" element={<SupplierListPage />} />
            </Route>

            <Route element={<PermissionRoute permission="CUSTOMER_READ" />}>
              <Route path="/customers" element={<CustomerListPage />} />
            </Route>

            <Route element={<PermissionRoute permission="PRODUCT_READ" />}>
              <Route path="/products" element={<ProductListPage />} />
            </Route>

            <Route element={<PermissionRoute permission="STOCK_MOVE" />}>
              <Route path="/stock-movements" element={<StockMovementPage />} />
            </Route>

            <Route element={<PermissionRoute permission="ORDER_READ" />}>
              <Route path="/orders" element={<OrderListPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
            </Route>

            <Route element={<PermissionRoute permission="REPORT_READ" />}>
              <Route path="/reports" element={<ReportsDashboardPage />} />
              <Route path="/reports/sales" element={<SalesReportPage />} />
              <Route path="/reports/inventory" element={<InventoryReportPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export default App;
