import express from 'express';
import {
  getSummary, getStockValue, getDispensingByDay,
  getTopDispensed, getCategoryBreakdown, getExpiryReport,
  exportInventoryPDF, exportDispensingPDF, exportStockMovementPDF,
} from '../controllers/reportController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// All report routes are restricted to Admin and Manager only
// as specified in the permissions matrix.

// ─── Data endpoints ──────────────────────────────────────────────────────────

router.get('/summary', authMiddleware, roleMiddleware('admin', 'manager', 'pharmacist'), getSummary);
router.get('/stock-value', authMiddleware, roleMiddleware('admin', 'manager', 'pharmacist'), getStockValue);
router.get('/dispensing-by-day', authMiddleware, roleMiddleware('admin', 'manager', 'pharmacist'), getDispensingByDay);
router.get('/top-dispensed', authMiddleware, roleMiddleware('admin', 'manager', 'pharmacist'), getTopDispensed);
router.get('/category-breakdown', authMiddleware, roleMiddleware('admin', 'manager', 'pharmacist'), getCategoryBreakdown);
router.get('/expiry-report', authMiddleware, roleMiddleware('admin', 'manager', 'pharmacist'), getExpiryReport);

// ─── PDF Export endpoints ────────────────────────────────────────────────────

router.get('/export/inventory', authMiddleware, roleMiddleware('admin', 'manager'), exportInventoryPDF);
router.get('/export/dispensing', authMiddleware, roleMiddleware('admin', 'manager'), exportDispensingPDF);
router.get('/export/stock-movement', authMiddleware, roleMiddleware('admin', 'manager'), exportStockMovementPDF);

export default router;
