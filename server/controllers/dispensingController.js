import asyncHandler from 'express-async-handler';
import Drug from '../models/Drug.js';
import StockMovement from '../models/StockMovement.js';
import DispensingRecord from '../models/DispensingRecord.js';
import AuditLog from '../models/AuditLog.js';
import { generateDispensingReceipt } from '../utils/pdfGenerator.js';

/**
 * Helper: Generate a sequential dispensing code for the current year.
 * Format: DISP-YYYYNNNNN (e.g. DISP-20250001)
 */
const generateDispensingCode = async () => {
  const year = new Date().getFullYear();
  const prefix = `DISP-${year}`;

  const lastRecord = await DispensingRecord.findOne({
    dispensingCode: { $regex: `^${prefix}` },
  }).sort({ dispensingCode: -1 });

  let nextNum = 1;
  if (lastRecord) {
    const numericPart = parseInt(lastRecord.dispensingCode.replace(prefix, ''), 10);
    if (!isNaN(numericPart)) nextNum = numericPart + 1;
  }

  return `${prefix}${String(nextNum).padStart(5, '0')}`;
};

/**
 * POST /api/dispensing
 * Admin and Pharmacist — Record a new dispensing transaction.
 *
 * Validation workflow:
 * 1. Every drug must exist, be active, and not expired
 * 2. Requested quantity must not exceed current stock
 * 3. Stock is deducted atomically for each item
 * 4. StockMovement records are created for each deduction
 * 5. Total amount is auto-calculated from line totals
 * 6. Dispensing code is auto-generated
 * 7. Alert middleware is triggered for low-stock checks
 */
const createDispensing = asyncHandler(async (req, res) => {
  const {
    patientName, patientID, patientPhone, prescribedBy,
    items, paymentMethod, notes,
  } = req.body;

  if (!patientName) {
    res.status(400);
    throw new Error('Patient name is required');
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error('At least one drug item must be provided');
  }

  const checkedDrugIds = [];
  const processedItems = [];
  let totalAmount = 0;

  // Process each drug item sequentially to prevent race conditions
  for (const item of items) {
    const { drug: drugId, quantity } = item;

    if (!drugId || !quantity || quantity <= 0) {
      res.status(400);
      throw new Error('Each item must have a valid drug ID and a positive quantity');
    }

    // Atomically decrement stock only if sufficient quantity is available
    // findOneAndUpdate with a condition prevents over-dispensing race conditions
    const drug = await Drug.findOneAndUpdate(
      {
        _id: drugId,
        isActive: true,
        quantityInStock: { $gte: quantity },
      },
      { $inc: { quantityInStock: -quantity } },
      { new: true }
    ).populate('category', 'name');

    if (!drug) {
      // Check if drug exists but has insufficient stock
      const existingDrug = await Drug.findById(drugId);
      if (!existingDrug) {
        res.status(400);
        throw new Error(`Drug with ID "${drugId}" not found`);
      }
      if (!existingDrug.isActive) {
        res.status(400);
        throw new Error(`"${existingDrug.name}" is deactivated and cannot be dispensed`);
      }
      res.status(400);
      throw new Error(
        `Insufficient stock for "${existingDrug.name}". Available: ${existingDrug.quantityInStock}, Requested: ${quantity}`
      );
    }

    // Prevent dispensing expired drugs
    if (drug.expiryDate && drug.expiryDate < new Date()) {
      // Restore the deducted stock since we need to reject this
      await Drug.findByIdAndUpdate(drug._id, { $inc: { quantityInStock: quantity } });
      res.status(400);
      throw new Error(`"${drug.name}" has expired (${drug.expiryDate.toLocaleDateString('en-GB')}) and cannot be dispensed`);
    }

    checkedDrugIds.push(drug._id);

    const lineTotal = quantity * drug.sellingPrice;
    totalAmount += lineTotal;

    processedItems.push({
      drug: drug._id,
      drugName: drug.name,
      quantity,
      unitPrice: drug.sellingPrice,
      totalPrice: lineTotal,
      expiryDate: drug.expiryDate,
      batchNumber: drug.batchNumber,
    });

    // Create StockOut movement for this drug
    await StockMovement.create({
      drug: drug._id,
      movementType: 'Stock Out',
      quantity: -quantity,
      previousStock: drug.quantityInStock + quantity,
      newStock: drug.quantityInStock,
      reason: `Dispensed to patient: ${patientName}`,
      performedBy: req.user._id,
      notes: `Dispensing for ${patientName} — ${prescribedBy ? `Rx: ${prescribedBy}` : ''}`,
    });
  }

  // Generate dispensing code
  const dispensingCode = await generateDispensingCode();

  const dispensingRecord = await DispensingRecord.create({
    dispensingCode,
    patientName,
    patientID,
    patientPhone,
    prescribedBy,
    dispensedBy: req.user._id,
    items: processedItems,
    totalAmount,
    paymentMethod: paymentMethod || 'Cash',
    notes,
  });

  // Signal alert middleware to check all affected drugs
  res.locals.checkedDrugIds = checkedDrugIds;

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Dispense Drugs',
    targetModel: 'DispensingRecord',
    targetId: dispensingRecord._id,
    details: `Dispensed ${processedItems.length} item(s) to ${patientName}. Code: ${dispensingCode}. Amount: NGN ${totalAmount}`,
    ipAddress: req.ip,
  });

  const populated = await DispensingRecord.findById(dispensingRecord._id)
    .populate('dispensedBy', 'fullName')
    .populate('items.drug', 'name drugCode');

  res.status(201).json({ success: true, dispensing: populated });
});

/**
 * GET /api/dispensing
 * All roles — List dispensing records with pagination, search, and filtering.
 *
 * Filters: patientName, patientID, dispensingCode, paymentMethod,
 *          dispensedBy, startDate, endDate
 */
const getDispensingRecords = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.search) {
    const s = req.query.search;
    filter.$or = [
      { patientName: { $regex: s, $options: 'i' } },
      { patientID: { $regex: s, $options: 'i' } },
      { dispensingCode: { $regex: s, $options: 'i' } },
    ];
  }

  if (req.query.patientID) filter.patientID = req.query.patientID;
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
  if (req.query.dispensedBy) filter.dispensedBy = req.query.dispensedBy;

  if (req.query.startDate || req.query.endDate) {
    filter.date = {};
    if (req.query.startDate) filter.date.$gte = new Date(req.query.startDate);
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  const [records, total] = await Promise.all([
    DispensingRecord.find(filter)
      .populate('dispensedBy', 'fullName')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit),
    DispensingRecord.countDocuments(filter),
  ]);

  res.json({
    success: true,
    dispensings: records,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/**
 * GET /api/dispensing/:id
 * All roles — Get a single dispensing record with full details.
 */
const getDispensingById = asyncHandler(async (req, res) => {
  const record = await DispensingRecord.findById(req.params.id)
    .populate('dispensedBy', 'fullName')
    .populate('items.drug', 'name drugCode category strength dosageForm');

  if (!record) {
    res.status(404);
    throw new Error('Dispensing record not found');
  }

  res.json({ success: true, dispensing: record });
});

/**
 * GET /api/dispensing/patient/:patientId
 * All roles — Get all dispensing records for a specific patient ID.
 */
const getDispensingByPatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const records = await DispensingRecord.find({ patientID: patientId })
    .populate('dispensedBy', 'fullName')
    .sort({ date: -1 });

  if (records.length === 0) {
    return res.json({ success: true, dispensings: [], message: 'No dispensing records found for this patient' });
  }

  res.json({ success: true, dispensings: records });
});

/**
 * GET /api/dispensing/:id/receipt
 * All roles — Generate and download a PDF receipt for a dispensing transaction.
 */
const getDispensingReceipt = asyncHandler(async (req, res) => {
  const record = await DispensingRecord.findById(req.params.id)
    .populate('dispensedBy', 'fullName');

  if (!record) {
    res.status(404);
    throw new Error('Dispensing record not found');
  }

  const pdfBuffer = await generateDispensingReceipt(record);

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="receipt-${record.dispensingCode}.pdf"`,
    'Content-Length': pdfBuffer.length,
  });

  res.send(pdfBuffer);
});

export {
  createDispensing, getDispensingRecords, getDispensingById,
  getDispensingByPatient, getDispensingReceipt,
};
