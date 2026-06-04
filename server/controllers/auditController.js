import asyncHandler from 'express-async-handler';
import AuditLog from '../models/AuditLog.js';

/**
 * GET /api/audit
 * Admin only — Get all audit logs with pagination and filtering.
 *
 * Filters:
 *   performedBy — User ID
 *   action      — Partial match (e.g. "Create", "Update", "Login")
 *   targetModel — e.g. "Drug", "User", "DispensingRecord"
 *   startDate, endDate — Date range
 */
const getAuditLogs = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.performedBy) filter.performedBy = req.query.performedBy;

  if (req.query.action) {
    filter.action = { $regex: req.query.action, $options: 'i' };
  }

  if (req.query.targetModel) {
    filter.targetModel = { $regex: req.query.targetModel, $options: 'i' };
  }

  if (req.query.startDate || req.query.endDate) {
    filter.timestamp = {};
    if (req.query.startDate) filter.timestamp.$gte = new Date(req.query.startDate);
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.timestamp.$lte = end;
    }
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('performedBy', 'fullName email role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    logs,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export { getAuditLogs };
