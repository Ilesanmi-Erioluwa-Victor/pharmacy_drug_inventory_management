import express from 'express';
import { getAuditLogs } from '../controllers/auditController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// All audit log routes are restricted to Admin only

router.get('/', authMiddleware, roleMiddleware('admin'), getAuditLogs);

export default router;
