import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

/**
 * RoleRoute — Role-Based Access Control Gate
 *
 * Defense explanation:
 * After ProtectedRoute confirms the user is authenticated, RoleRoute further
 * restricts access based on the user's role. It accepts an array of permitted
 * roles and compares it against the user's role from AuthContext.
 *
 * Flow:
 *   1. If user is not authenticated → redirect to /login
 *   2. If user's role is NOT in the permittedRoles array → redirect to /unauthorized
 *   3. If user's role IS permitted → render child routes via <Outlet />
 *
 * Usage in AppRoutes:
 *   <Route element={<RoleRoute roles={['admin']} />}>
 *     <Route path="/admin/users" element={<UserManagement />} />
 *   </Route>
 *
 *   <Route element={<RoleRoute roles={['admin', 'manager']} />}>
 *     <Route path="/reports" element={<Reports />} />
 *   </Route>
 */

export default function RoleRoute({ roles = [] }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-neutral-500 text-sm">Verifying access...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Role check — if the user's role is not in the allowed list, deny access
  if (!roles.includes(user?.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
