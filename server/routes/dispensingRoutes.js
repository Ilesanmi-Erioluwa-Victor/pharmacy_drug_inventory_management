import express from 'express';
import {
  createDispensing, getDispensingRecords, getDispensingById,
  getDispensingByPatient, getDispensingReceipt,
} from '../controllers/dispensingController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import alertMiddleware from '../middleware/alertMiddleware.js';

const router = express.Router();

// ─── Read routes — all authenticated roles ───────────────────────────────────

router.get('/', authMiddleware, getDispensingRecords);
router.get('/patient/:patientId', authMiddleware, getDispensingByPatient);
router.get('/:id', authMiddleware, getDispensingById);
router.get('/:id/receipt', authMiddleware, getDispensingReceipt);

// ─── Write routes — Admin and Pharmacist only (with alert check) ─────────────

router.post('/', authMiddleware, roleMiddleware('admin', 'pharmacist'), createDispensing, alertMiddleware);

export default router;
