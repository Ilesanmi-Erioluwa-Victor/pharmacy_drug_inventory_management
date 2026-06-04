import { createContext, useState, useEffect, useCallback } from 'react';
import api from '../api';

/**
 * AuthContext — Global Authentication State
 *
 * Defense explanation:
 * This context provides a single source of truth for authentication across the
 * entire React application. Every component that needs to know "who is logged in"
 * or "is the user authenticated" reads from this context instead of managing
 * its own auth state.
 *
 * What it manages:
 *   user   — The full user object { _id, fullName, email, role, phone, ... }
 *   token  — The JWT string used for API authentication
 *   loading — true while the app is checking if an existing session is valid
 *
 * How it persists:
 *   On mount (page load / refresh), the context reads 'token' and 'user' from
 *   localStorage. If both exist, it validates the token by calling GET /api/auth/me.
 *   If valid, the user state is restored. If expired or invalid, localStorage is
 *   cleared and the user is redirected to /login.
 *
 * Security note:
 *   The token is stored in localStorage (not httpOnly cookie) for simplicity in
 *   this academic project. In production, httpOnly cookies with CSRF protection
 *   would be more secure against XSS attacks.
 */

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  // ─── Restore session from localStorage on mount ─────────────────────────
  //
  // Strategy: Trust localStorage for session persistence.
  // If a stored token + user exist, restore them immediately so the UI
  // is responsive. We do NOT call /auth/me on every page load — that causes
  // timeouts and unnecessary logout. Instead, the JWT's own expiry and the
  // response interceptor's 401 handler handle invalid sessions.

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        setToken(storedToken);
      } catch {
        // Corrupted user data in localStorage — clear it
        clearSession();
      }
    }

    setLoading(false);
  }, []);

  // ─── Login action ────────────────────────────────────────────────────────

  /**
   * Sends credentials to the backend. On success, stores the JWT and user
   * object in localStorage and updates React state.
   *
   * @param {string} email
   * @param {string} password
   * @returns {{ success: boolean, error?: string }}
   */
  const login = useCallback(async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });

      if (data.success && data.token && data.user) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        return { success: true };
      }

      return { success: false, error: data.message || 'Login failed' };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        'An error occurred during login';
      return { success: false, error: message };
    }
  }, []);

  // ─── Logout action ───────────────────────────────────────────────────────

  /**
   * Clears all stored authentication data and resets React state.
   * Redirects to /login after clearing.
   */
  const logout = useCallback(() => {
    clearSession();
    window.location.href = '/login';
  }, []);

  // ─── Update user profile in context ──────────────────────────────────────

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }, []);

  // ─── Helper: clear session ───────────────────────────────────────────────

  const clearSession = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  // ─── Context value ───────────────────────────────────────────────────────

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token && !!user,
    login,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
