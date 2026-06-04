import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { KeyIcon, CubeIcon, ExclamationCircleIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import api from '../../api';

/**
 * ResetPassword — Set new password using token from email link
 *
 * POST /auth/reset-password/:token with { password }
 */
export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-primary rounded-xl flex items-center justify-center mb-4">
            <CubeIcon className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-900">Reset Password</h1>
          <p className="mt-2 text-neutral-500">Enter your new password</p>
        </div>

        {success ? (
          <div className="card p-6 text-center">
            <div className="mx-auto w-16 h-16 bg-status-success/10 rounded-full flex items-center justify-center mb-4">
              <CheckCircleIcon className="w-8 h-8 text-status-success" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-900 mb-2">Password Reset!</h2>
            <p className="text-neutral-500 mb-6">
              Your password has been updated. Redirecting to login...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card p-6">
            {error && (
              <div className="mb-4 p-3 bg-status-danger/10 border border-status-danger/20 rounded-lg flex items-center gap-2 text-status-danger text-sm">
                <ExclamationCircleIcon className="w-5 h-5 flex-shrink-0" />
                {error}
              </div>
            )}
            <div className="mb-4">
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                New Password
              </label>
              <div className="relative">
                <KeyIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-10 w-full"
                  placeholder="Min 6 characters"
                />
              </div>
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <KeyIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-field pl-10 w-full"
                  placeholder="Re-enter password"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <p className="mt-4 text-center text-sm text-neutral-500">
              <Link to="/login" className="text-primary hover:text-primary-dark font-medium">
                Back to Login
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
