import { Navigate, useLocation, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

/**
 * ProtectedRoute — Authentication Gate
 *
 * Defense explanation:
 * This component wraps any route that requires a logged-in user. It reads the
 * authentication state from AuthContext. If the user is not authenticated,
 * it redirects to /login while preserving the intended destination in the
 * location state so the login page can redirect back after successful login.
 *
 * Flow:
 *   1. Check if user is authenticated (token + user object exist)
 *   2. If YES → render the child routes (Outlet)
 *   3. If NO  → redirect to /login with { from: currentPath } in state
 *   4. If loading (checking session) → show spinner
 *
 * Usage in AppRoutes:
 *   <Route element={<ProtectedRoute />}>
 *     <Route path="/dashboard" element={<Dashboard />} />
 *   </Route>
 */

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-neutral-500 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}
