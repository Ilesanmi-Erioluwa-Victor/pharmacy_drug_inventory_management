import express from 'express';
import {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} from '../controllers/userController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// All user management routes are restricted to Admin role only
// as specified in the permissions matrix in the PRD.

// POST /api/users — Create a new staff account
router.post('/', authMiddleware, roleMiddleware('admin'), createUser);

// GET /api/users — List all staff accounts (paginated, searchable)
router.get('/', authMiddleware, roleMiddleware('admin'), getUsers);

// GET /api/users/:id — Get a single user's details
router.get('/:id', authMiddleware, roleMiddleware('admin'), getUserById);

// PUT /api/users/:id — Update user details or toggle active status
router.put('/:id', authMiddleware, roleMiddleware('admin'), updateUser);

// DELETE /api/users/:id — Soft-delete (deactivate) a user
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteUser);

export default router;
