import express from 'express';
import { login, getMe, forgotPassword, resetPassword, updateProfile } from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// ─── Public Routes ───────────────────────────────────────────────────────────

// POST /api/auth/login — Authenticate and receive JWT
router.post('/login', login);

// POST /api/auth/forgot-password — Request password reset email
router.post('/forgot-password', forgotPassword);

// POST /api/auth/reset-password/:token — Reset password with token from email
router.post('/reset-password/:token', resetPassword);

// ─── Protected Routes (require valid JWT) ────────────────────────────────────

// GET /api/auth/me — Get current logged-in user's profile
router.get('/me', authMiddleware, getMe);

// PUT /api/auth/profile — Update own name, phone, or password
router.put('/profile', authMiddleware, updateProfile);

export default router;
