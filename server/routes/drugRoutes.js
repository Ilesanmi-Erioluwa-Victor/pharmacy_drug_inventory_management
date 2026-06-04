import express from 'express';
import {
  createDrug, getDrugs, getLowStockDrugs,
  getExpiringDrugs, getExpiredDrugs, getDrugById,
  updateDrug, deleteDrug,
} from '../controllers/drugController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// ─── Read routes — all authenticated roles ──────────────────────────────────

router.get('/', authMiddleware, getDrugs);
router.get('/low-stock', authMiddleware, getLowStockDrugs);
router.get('/expiring', authMiddleware, getExpiringDrugs);
router.get('/expired', authMiddleware, getExpiredDrugs);
router.get('/:id', authMiddleware, getDrugById);

// ─── Write routes — Admin and Pharmacist only ────────────────────────────────

router.post('/', authMiddleware, roleMiddleware('admin', 'pharmacist'), createDrug);
router.put('/:id', authMiddleware, roleMiddleware('admin', 'pharmacist'), updateDrug);

// ─── Delete — Admin only ─────────────────────────────────────────────────────

router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteDrug);

export default router;
