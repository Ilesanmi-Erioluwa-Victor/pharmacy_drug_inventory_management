import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";
import AuthenticatedLayout from "../components/layout/AuthenticatedLayout";

import Login from "../pages/auth/Login";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import Dashboard from "../pages/admin/Dashboard";
import StockOverview from "../pages/manager/StockOverview";
import DrugList from "../pages/drugs/DrugList";
import AddDrug from "../pages/drugs/AddDrug";
import EditDrug from "../pages/drugs/EditDrug";
import DrugDetail from "../pages/drugs/DrugDetail";
import StockIn from "../pages/stock/StockIn";
import StockAdjust from "../pages/stock/StockAdjust";
import Dispense from "../pages/dispensing/Dispense";
import DispensingHistory from "../pages/dispensing/DispensingHistory";
import DispensingDetail from "../pages/dispensing/DispensingDetail";
import LowStockAlerts from "../pages/alerts/LowStockAlerts";
import ExpiryAlerts from "../pages/alerts/ExpiryAlerts";
import SupplierManagement from "../pages/suppliers/SupplierManagement";
import CategoryManagement from "../pages/categories/CategoryManagement";
import Reports from "../pages/reports/Reports";
import UserManagement from "../pages/admin/UserManagement";
import AuditLogs from "../pages/admin/AuditLogs";
import Profile from "../pages/profile/Profile";

export default function AppRoutes() {
  return (
    <Routes>
      {/* ─── Public Routes ──────────────────────────────────────────────── */}
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route
        path="/unauthorized"
        element={
          <div className="min-h-screen flex items-center justify-center bg-neutral-50">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-status-danger mb-4">
                403
              </h1>
              <p className="text-xl text-neutral-600 mb-6">Access Denied</p>
              <p className="text-neutral-400 mb-8">
                You do not have permission to view this page.
              </p>
              <a href="/dashboard" className="btn-primary">
                Back to Dashboard
              </a>
            </div>
          </div>
        }
      />

      {/* ─── Redirect root to dashboard (will bounce to /login if not auth) ── */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* ─── Protected Routes (require authentication + layout shell) ──── */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout />}>
          {/* Dashboard — all roles */}
          <Route path="/dashboard" element={<Dashboard />} />

          {/* ─── Drug Inventory — all roles ────────────────────────────── */}
          <Route path="/drugs" element={<DrugList />} />
          <Route path="/drugs/new" element={<AddDrug />} />
          <Route path="/drugs/:id" element={<DrugDetail />} />
          <Route path="/drugs/:id/edit" element={<EditDrug />} />

          {/* ─── Stock Management — admin, pharmacist only ─────────────── */}
          <Route element={<RoleRoute roles={["admin", "pharmacist"]} />}>
            <Route path="/stock/in" element={<StockIn />} />
            <Route path="/stock/adjust" element={<StockAdjust />} />
          </Route>
          <Route path="/stock/history" element={<StockOverview />} />

          {/* ─── Dispensing — all roles for view, admin+pharmacist for create ── */}
          <Route element={<RoleRoute roles={["admin", "pharmacist"]} />}>
            <Route path="/dispensing/new" element={<Dispense />} />
          </Route>
          <Route path="/dispensing" element={<DispensingHistory />} />
          <Route path="/dispensing/:id" element={<DispensingDetail />} />
          <Route
            path="/dispensing/:id/receipt"
            element={<DispensingHistory />}
          />

          {/* ─── Alerts — all roles (read-only) ────────────────────────── */}
          <Route path="/alerts/low-stock" element={<LowStockAlerts />} />
          <Route path="/alerts/expiry" element={<ExpiryAlerts />} />

          {/* ─── Suppliers — admin + pharmacist ────────────────────────── */}
          <Route path="/suppliers" element={<SupplierManagement />} />

          {/* ─── Categories — admin only ───────────────────────────────── */}
          <Route element={<RoleRoute roles={["admin"]} />}>
            <Route path="/categories" element={<CategoryManagement />} />
          </Route>

          {/* ─── Reports — admin + manager ─────────────────────────────── */}
          <Route element={<RoleRoute roles={["admin", "manager"]} />}>
            <Route path="/reports" element={<Reports />} />
          </Route>

          {/* ─── Admin-only routes ─────────────────────────────────────── */}
          <Route element={<RoleRoute roles={["admin"]} />}>
            <Route path="/admin/users" element={<UserManagement />} />
            <Route path="/admin/audit-logs" element={<AuditLogs />} />
          </Route>

          {/* ─── Profile — all roles ───────────────────────────────────── */}
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      {/* ─── 404 Fallback ──────────────────────────────────────────────── */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center bg-neutral-50">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-neutral-300 mb-4">404</h1>
              <p className="text-xl text-neutral-600 mb-6">Page Not Found</p>
              <a href="/dashboard" className="btn-primary">
                Back to Dashboard
              </a>
            </div>
          </div>
        }
      />
    </Routes>
  );
}
