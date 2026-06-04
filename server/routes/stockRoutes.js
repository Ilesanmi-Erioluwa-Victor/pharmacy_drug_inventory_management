import express from 'express';
import {
  stockIn, adjustStock, writeOffStock,
  getStockHistory, getDrugStockHistory,
} from '../controllers/stockController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import alertMiddleware from '../middleware/alertMiddleware.js';

const router = express.Router();

// ─── Read routes — all authenticated roles ───────────────────────────────────

router.get('/history', authMiddleware, getStockHistory);
router.get('/drug/:drugId', authMiddleware, getDrugStockHistory);

// ─── Write routes — Admin and Pharmacist only (with alert check) ─────────────

router.post('/in', authMiddleware, roleMiddleware('admin', 'pharmacist'), stockIn, alertMiddleware);
router.post('/adjust', authMiddleware, roleMiddleware('admin', 'pharmacist'), adjustStock, alertMiddleware);
router.post('/writeoff', authMiddleware, roleMiddleware('admin', 'pharmacist'), writeOffStock, alertMiddleware);

export default router;
