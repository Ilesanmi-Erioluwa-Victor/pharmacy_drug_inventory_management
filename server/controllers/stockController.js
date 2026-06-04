import asyncHandler from 'express-async-handler';
import Drug from '../models/Drug.js';
import StockMovement from '../models/StockMovement.js';
import AuditLog from '../models/AuditLog.js';

/**
 * POST /api/stock/in
 * Admin and Pharmacist — Record new stock arrival for a drug.
 * Updates the drug's quantityInStock and creates a StockMovement record.
 */
const stockIn = asyncHandler(async (req, res) => {
  const { drugId, quantity, supplier, invoiceNumber, date, notes } = req.body;

  if (!drugId || !quantity || quantity <= 0) {
    res.status(400);
    throw new Error('Drug ID and a positive quantity are required');
  }

  const drug = await Drug.findById(drugId);
  if (!drug) {
    res.status(404);
    throw new Error('Drug not found');
  }

  if (!drug.isActive) {
    res.status(400);
    throw new Error('Cannot add stock to a deactivated drug');
  }

  const previousStock = drug.quantityInStock;
  const newStock = previousStock + quantity;

  drug.quantityInStock = newStock;
  await drug.save();

  const movement = await StockMovement.create({
    drug: drug._id,
    movementType: 'Stock In',
    quantity,
    previousStock,
    newStock,
    reason: 'Restock',
    supplier: supplier || undefined,
    invoiceNumber,
    performedBy: req.user._id,
    date: date || Date.now(),
    notes,
  });

  // Signal alert middleware to check this drug
  res.locals.checkedDrugIds = [drug._id];

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Stock In',
    targetModel: 'Drug',
    targetId: drug._id,
    details: `Added ${quantity} units to ${drug.name} (${drug.drugCode}). Previous: ${previousStock}, New: ${newStock}`,
    ipAddress: req.ip,
  });

  const populated = await StockMovement.findById(movement._id)
    .populate('drug', 'name drugCode')
    .populate('supplier', 'name')
    .populate('performedBy', 'fullName');

  res.json({ success: true, movement: populated, drug: { _id: drug._id, name: drug.name, quantityInStock: drug.quantityInStock } });
});

/**
 * POST /api/stock/adjust
 * Admin and Pharmacist — Adjust stock quantity (add or reduce) with a reason.
 */
const adjustStock = asyncHandler(async (req, res) => {
  const { drugId, quantity, adjustmentType, reason, notes } = req.body;

  if (!drugId || quantity === undefined || quantity <= 0) {
    res.status(400);
    throw new Error('Drug ID and a positive quantity are required');
  }

  if (!['add', 'reduce'].includes(adjustmentType)) {
    res.status(400);
    throw new Error('adjustmentType must be "add" or "reduce"');
  }

  if (!reason) {
    res.status(400);
    throw new Error('A reason is required for stock adjustments (e.g. "Stock count correction")');
  }

  const drug = await Drug.findById(drugId);
  if (!drug) {
    res.status(404);
    throw new Error('Drug not found');
  }

  const previousStock = drug.quantityInStock;
  let newStock;

  if (adjustmentType === 'add') {
    newStock = previousStock + quantity;
  } else {
    if (quantity > previousStock) {
      res.status(400);
      throw new Error(`Cannot reduce by ${quantity}. Current stock is only ${previousStock}.`);
    }
    newStock = previousStock - quantity;
  }

  drug.quantityInStock = newStock;
  await drug.save();

  const movement = await StockMovement.create({
    drug: drug._id,
    movementType: 'Adjustment',
    quantity: adjustmentType === 'reduce' ? -quantity : quantity,
    previousStock,
    newStock,
    reason,
    performedBy: req.user._id,
    notes,
  });

  res.locals.checkedDrugIds = [drug._id];

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Stock Adjustment',
    targetModel: 'Drug',
    targetId: drug._id,
    details: `Adjusted stock for ${drug.name}: ${adjustmentType} ${quantity}. Reason: ${reason}`,
    ipAddress: req.ip,
  });

  const populated = await StockMovement.findById(movement._id)
    .populate('drug', 'name drugCode')
    .populate('performedBy', 'fullName');

  res.json({ success: true, movement: populated, drug: { _id: drug._id, name: drug.name, quantityInStock: drug.quantityInStock } });
});

/**
 * POST /api/stock/writeoff
 * Admin and Pharmacist — Write off damaged, expired, or lost stock.
 */
const writeOffStock = asyncHandler(async (req, res) => {
  const { drugId, quantity, reason, notes } = req.body;

  if (!drugId || !quantity || quantity <= 0) {
    res.status(400);
    throw new Error('Drug ID and a positive quantity are required');
  }

  if (!reason) {
    res.status(400);
    throw new Error('A reason is required for write-off (e.g. "Damaged goods", "Expired")');
  }

  const drug = await Drug.findById(drugId);
  if (!drug) {
    res.status(404);
    throw new Error('Drug not found');
  }

  if (quantity > drug.quantityInStock) {
    res.status(400);
    throw new Error(`Cannot write off ${quantity} units. Current stock is only ${drug.quantityInStock}.`);
  }

  const previousStock = drug.quantityInStock;
  const newStock = previousStock - quantity;

  drug.quantityInStock = newStock;
  await drug.save();

  const movement = await StockMovement.create({
    drug: drug._id,
    movementType: 'Damage Write-Off',
    quantity: -quantity,
    previousStock,
    newStock,
    reason,
    performedBy: req.user._id,
    notes,
  });

  res.locals.checkedDrugIds = [drug._id];

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Write Off Stock',
    targetModel: 'Drug',
    targetId: drug._id,
    details: `Wrote off ${quantity} units of ${drug.name}. Reason: ${reason}`,
    ipAddress: req.ip,
  });

  const populated = await StockMovement.findById(movement._id)
    .populate('drug', 'name drugCode')
    .populate('performedBy', 'fullName');

  res.json({ success: true, movement: populated, drug: { _id: drug._id, name: drug.name, quantityInStock: drug.quantityInStock } });
});

/**
 * GET /api/stock/history
 * All roles — Get all stock movements with pagination and filtering.
 * Filters: drug, movementType, date range, performedBy.
 */
const getStockHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.drug) filter.drug = req.query.drug;
  if (req.query.movementType) {
    const types = req.query.movementType.split(',');
    filter.movementType = { $in: types };
  }
  if (req.query.performedBy) filter.performedBy = req.query.performedBy;

  if (req.query.startDate || req.query.endDate) {
    filter.date = {};
    if (req.query.startDate) filter.date.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.date.$lte = new Date(req.query.endDate);
  }

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('drug', 'name drugCode')
      .populate('performedBy', 'fullName')
      .populate('supplier', 'name')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit),
    StockMovement.countDocuments(filter),
  ]);

  res.json({
    success: true,
    movements,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/**
 * GET /api/stock/drug/:drugId
 * All roles — Get stock movement history for a specific drug.
 */
const getDrugStockHistory = asyncHandler(async (req, res) => {
  const { drugId } = req.params;

  const drug = await Drug.findById(drugId).select('name drugCode');
  if (!drug) {
    res.status(404);
    throw new Error('Drug not found');
  }

  const movements = await StockMovement.find({ drug: drugId })
    .populate('performedBy', 'fullName')
    .populate('supplier', 'name')
    .sort({ date: -1 });

  res.json({ success: true, drug, movements });
});

export { stockIn, adjustStock, writeOffStock, getStockHistory, getDrugStockHistory };
