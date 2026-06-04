import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  EyeIcon,
  EyeSlashIcon,
  CubeIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import useAuth from '../../hooks/useAuth';

/**
 * Login Page
 *
 * Design spec (from PRD):
 *   Primary button: primary.DEFAULT (#1B4F8A) with white text
 *   Full-screen centered login card
 *   Show/hide password toggle
 *   Error message for invalid credentials
 *   Redirect to role-based dashboard on success
 *
 * Security notes for defense:
 *   1. Credentials are sent to POST /api/auth/login
 *   2. Backend verifies bcrypt hash, returns JWT
 *   3. Token + user object stored in localStorage via AuthContext
 *   4. Role-based redirect: admin→/dashboard, pharmacist→/dashboard, manager→/dashboard
 *   5. Session expiry message displayed if ?session=expired is in URL
 */

const roleRedirect = {
  admin: '/dashboard',
  pharmacist: '/dashboard',
  manager: '/dashboard',
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, user, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Check if redirected due to session expiry
  const sessionExpired = new URLSearchParams(location.search).get('session') === 'expired';

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      const redirectPath = roleRedirect[user.role] || '/dashboard';
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, user, loading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password');
      return;
    }

    setSubmitting(true);

    const result = await login(email.trim(), password);

    if (result.success) {
      // Login succeeded — AuthContext updates state, useEffect above handles redirect
      navigate('/dashboard', { replace: true });
    } else {
      setError(result.error);
    }

    setSubmitting(false);
  };

  // Don't render login form if already authenticated (prevents flash)
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-dark via-primary to-primary-light px-4 py-12">
      {/* Login card */}
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <CubeIcon className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            Pharmacy Inventory
          </h1>
          <p className="text-primary-pale text-sm mt-1">
            Sign in to manage your pharmacy
          </p>
        </div>

        {/* Form card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Session expired warning */}
          {sessionExpired && (
            <div className="flex items-center gap-2 bg-warning-light border border-warning/30 text-warning-dark rounded-lg px-4 py-3 mb-6 text-sm">
              <ExclamationCircleIcon className="w-5 h-5 flex-shrink-0" />
              <span>Your session has expired. Please log in again.</span>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-status-danger/20 text-status-danger rounded-lg px-4 py-3 mb-6 text-sm">
              <ExclamationCircleIcon className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-neutral-700 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@pharmacy.com"
                className="input-field"
              />
            </div>

            {/* Password field */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-neutral-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="w-5 h-5" />
                  ) : (
                    <EyeIcon className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Forgot password link */}
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-sm text-primary hover:text-primary-light transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary text-white font-semibold py-3 px-4 rounded-lg hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-primary-light focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 pt-6 border-t border-neutral-100">
            <p className="text-xs text-neutral-400 text-center mb-3">Demo Credentials</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { role: 'Admin', email: 'admin@pharmacy.com', pass: 'Admin@1234' },
                { role: 'Pharmacist', email: 'pharmacist@pharmacy.com', pass: 'Pharma@1234' },
                { role: 'Manager', email: 'manager@pharmacy.com', pass: 'Manager@1234' },
              ].map((cred) => (
                <button
                  key={cred.role}
                  type="button"
                  onClick={() => {
                    setEmail(cred.email);
                    setPassword(cred.pass);
                  }}
                  className="bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-lg p-2 transition-colors text-center"
                >
                  <span className="font-medium text-neutral-700 block">{cred.role}</span>
                  <span className="text-neutral-400 text-[10px] block mt-0.5">Click to fill</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
