import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EnvelopeIcon, CubeIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import api from '../../api';

/**
 * ForgotPassword — Request password reset email
 *
 * POST /auth/forgot-password with { email }
 */
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reset email');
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
          <h1 className="text-2xl font-bold text-neutral-900">Forgot Password</h1>
          <p className="mt-2 text-neutral-500">Enter your email to receive a reset link</p>
        </div>

        {success ? (
          <div className="card p-6 text-center">
            <div className="mx-auto w-16 h-16 bg-status-success/10 rounded-full flex items-center justify-center mb-4">
              <EnvelopeIcon className="w-8 h-8 text-status-success" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-900 mb-2">Check Your Email</h2>
            <p className="text-neutral-500 mb-6">
              If an account exists with <strong>{email}</strong>, you will receive a password reset link shortly.
            </p>
            <Link to="/login" className="btn-primary inline-block">
              Back to Login
            </Link>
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
                Email Address
              </label>
              <div className="relative">
                <EnvelopeIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-10 w-full"
                  placeholder="you@pharmacy.com"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
            <p className="mt-4 text-center text-sm text-neutral-500">
              Remember your password?{' '}
              <Link to="/login" className="text-primary hover:text-primary-dark font-medium">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
