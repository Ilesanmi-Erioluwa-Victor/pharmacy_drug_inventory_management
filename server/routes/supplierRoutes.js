import express from 'express';
import {
  createSupplier,
  getSuppliers,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
} from '../controllers/supplierController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// POST /api/suppliers — Add new supplier (Admin, Pharmacist)
router.post('/', authMiddleware, roleMiddleware('admin', 'pharmacist'), createSupplier);

// GET /api/suppliers — List all suppliers (all authenticated roles)
router.get('/', authMiddleware, getSuppliers);

// GET /api/suppliers/:id — Single supplier with their supplied drugs (all authenticated roles)
router.get('/:id', authMiddleware, getSupplierById);

// PUT /api/suppliers/:id — Update supplier (Admin, Pharmacist)
router.put('/:id', authMiddleware, roleMiddleware('admin', 'pharmacist'), updateSupplier);

// DELETE /api/suppliers/:id — Deactivate supplier (Admin only)
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteSupplier);

export default router;
