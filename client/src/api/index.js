import axios from 'axios';

/**
 * Axios API Instance
 *
 * Centralised HTTP client for all backend communication.
 *
 * Security workflow (defense explanation):
 * ──────────────────────────────────────────────────────────────────────────────
 * 1. REQUEST INTERCEPTOR — Before every outgoing request:
 *    a. Reads the JWT token from localStorage (where the login page stores it)
 *    b. If the token exists, attaches it as an Authorization: Bearer <token> header
 *    c. This means every API call automatically includes authentication
 *       without the developer manually adding the header each time
 *
 * 2. RESPONSE INTERCEPTOR — On every incoming response:
 *    a. If the request succeeds, returns the response unchanged
 *    b. If the response contains a 401 status:
 *       - The JWT has expired or is invalid
 *       - Automatically clears the token and user from localStorage
 *       - Redirects to /login so the session is terminated
 *    c. This is the single point that handles session expiry across the entire app
 *       rather than handling it in every individual page/component
 *
 * Base URL:
 *    In development Vite proxies /api/* to http://localhost:5000,
 *    so the base URL is just '/api' (relative). In production,
 *    set VITE_API_URL via .env to the deployed backend origin.
 * ──────────────────────────────────────────────────────────────────────────────
 */

const api = axios.create({
  // In development, Vite's proxy rewrites /api/* to the backend.
  // In production, VITE_API_URL should be set in .env
  baseURL: import.meta.env.VITE_API_URL || '/api',

  // Timeout after 30 seconds to prevent hanging requests
  timeout: 30000,

  // Always send JSON content type
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Request Interceptor: Attach JWT Token ───────────────────────────────────

api.interceptors.request.use(
  (config) => {
    // Read the token fresh on every request (user might have logged in/out)
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor: Handle 401 Session Expiry ─────────────────────────

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If the server returned 401 Unauthorized, the session is invalid
    if (error.response && error.response.status === 401) {
      // Clear stored authentication data
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Only redirect if not already on the login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login?session=expired';
      }
    }

    // Pass the error to the calling code so it can handle UI feedback
    return Promise.reject(error);
  }
);

export default api;
