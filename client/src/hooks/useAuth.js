import { useContext } from 'react';
import AuthContext from '../context/AuthContext';

/**
 * useAuth — Convenience hook to consume AuthContext
 *
 * Must be used inside a component that is a descendant of <AuthProvider>.
 * Throws a clear error if used outside the provider so students get a
 * helpful message instead of a cryptic "Cannot read property" error.
 *
 * Usage:
 *   const { user, isAuthenticated, login, logout } = useAuth();
 */

const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an <AuthProvider>. ' +
      'Wrap your component tree with <AuthProvider> in main.jsx.'
    );
  }

  return context;
};

export default useAuth;
