import express from 'express';
import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// POST /api/categories — Create category (Admin only)
router.post('/', authMiddleware, roleMiddleware('admin'), createCategory);

// GET /api/categories — List all categories (all authenticated roles)
router.get('/', authMiddleware, getCategories);

// GET /api/categories/:id — Single category with its drugs (all authenticated roles)
router.get('/:id', authMiddleware, getCategoryById);

// PUT /api/categories/:id — Update category (Admin only)
router.put('/:id', authMiddleware, roleMiddleware('admin'), updateCategory);

// DELETE /api/categories/:id — Delete category (Admin only)
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteCategory);

export default router;
