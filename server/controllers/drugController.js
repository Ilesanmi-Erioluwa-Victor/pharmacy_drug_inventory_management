import asyncHandler from 'express-async-handler';
import Drug from '../models/Drug.js';
import AuditLog from '../models/AuditLog.js';
import StockMovement from '../models/StockMovement.js';
import DispensingRecord from '../models/DispensingRecord.js';
import generateDrugCode from '../utils/generateDrugCode.js';

/**
 * POST /api/drugs
 * Admin and Pharmacist — Add a new drug to inventory.
 * Automatically generates a sequential drugCode (DRG-NNNN).
 * Checks for duplicate: same name + dosageForm + strength + batchNumber.
 */
const createDrug = asyncHandler(async (req, res) => {
  const {
    name, genericName, brand, category, supplier,
    dosageForm, strength, unit, unitPrice, sellingPrice,
    quantityInStock, minimumStockLevel, expiryDate, manufacturingDate,
    batchNumber, storageCondition, description, image,
  } = req.body;

  if (!name || !category || !unitPrice === undefined || !sellingPrice === undefined || !expiryDate) {
    res.status(400);
    throw new Error('Required fields: name, category, unitPrice, sellingPrice, expiryDate');
  }

  // Duplicate prevention: same name + dosageForm + strength + batchNumber
  if (name && dosageForm && strength && batchNumber) {
    const existing = await Drug.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') },
      dosageForm,
      strength,
      batchNumber,
      isActive: true,
    });
    if (existing) {
      res.status(400);
      throw new Error(
        `A drug named "${name}" (${dosageForm}, ${strength}, batch: ${batchNumber}) already exists (${existing.drugCode}).`
      );
    }
  }

  const drugCode = await generateDrugCode();

  const drug = await Drug.create({
    drugCode,
    name,
    genericName,
    brand,
    category,
    supplier: supplier || undefined,
    dosageForm: dosageForm || 'Tablet',
    strength,
    unit,
    unitPrice,
    sellingPrice,
    quantityInStock: quantityInStock || 0,
    minimumStockLevel: minimumStockLevel || 10,
    expiryDate,
    manufacturingDate,
    batchNumber,
    storageCondition: storageCondition || 'Room Temperature',
    description,
    image,
    addedBy: req.user._id,
  });

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Create Drug',
    targetModel: 'Drug',
    targetId: drug._id,
    details: `Created drug: ${drug.name} (${drug.drugCode})`,
    ipAddress: req.ip,
  });

  const populated = await Drug.findById(drug._id)
    .populate('category', 'name')
    .populate('supplier', 'name phone')
    .populate('addedBy', 'fullName');

  res.status(201).json({ success: true, drug: populated });
});

/**
 * GET /api/drugs
 * All authenticated roles — List drugs with pagination, search, filter, and sort.
 *
 * Query params:
 *   search    — match against name, genericName, brand, drugCode
 *   category  — ObjectId filter
 *   supplier  — ObjectId filter
 *   dosageForm — enum filter
 *   status    — 'in-stock' | 'low-stock' | 'out-of-stock' | 'expired' | 'expiring-soon'
 *   sortBy    — field to sort (name, quantityInStock, expiryDate, unitPrice, sellingPrice)
 *   order     — 'asc' | 'desc'
 *   page, limit — pagination
 */
const getDrugs = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { isActive: true };
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  // Text search across name, genericName, brand, drugCode
  if (req.query.search) {
    const s = req.query.search.trim();
    filter.$or = [
      { name: { $regex: s, $options: 'i' } },
      { genericName: { $regex: s, $options: 'i' } },
      { brand: { $regex: s, $options: 'i' } },
      { drugCode: { $regex: s, $options: 'i' } },
    ];
  }

  if (req.query.category) filter.category = req.query.category;
  if (req.query.supplier) filter.supplier = req.query.supplier;
  if (req.query.dosageForm) filter.dosageForm = req.query.dosageForm;

  // Status-based filtering
  if (req.query.status) {
    switch (req.query.status) {
      case 'in-stock':
        filter.quantityInStock = { $gt: 0 };
        break;
      case 'low-stock':
        filter.$expr = {
          $and: [
            { $gt: ['$quantityInStock', 0] },
            { $lte: ['$quantityInStock', '$minimumStockLevel'] },
          ],
        };
        break;
      case 'out-of-stock':
        filter.quantityInStock = 0;
        break;
      case 'expired':
        filter.expiryDate = { $lt: now };
        break;
      case 'expiring-soon':
        filter.expiryDate = { $gt: now, $lte: in30Days };
        break;
    }
  }

  // Sort
  const sortField = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.order === 'asc' ? 1 : -1;
  const sortObj = {};
  sortObj[sortField] = sortOrder;

  const [drugs, total] = await Promise.all([
    Drug.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'name phone')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Drug.countDocuments(filter),
  ]);

  // Attach computed status to each drug
  const enriched = drugs.map((d) => {
    const obj = d.toObject();
    if (d.expiryDate && d.expiryDate < now) {
      obj.stockStatus = 'Expired';
    } else if (d.quantityInStock === 0) {
      obj.stockStatus = 'Out of Stock';
    } else if (d.quantityInStock <= d.minimumStockLevel) {
      obj.stockStatus = 'Low Stock';
    } else if (d.expiryDate && d.expiryDate <= in30Days) {
      obj.stockStatus = 'Expiring Soon';
    } else {
      obj.stockStatus = 'In Stock';
    }
    return obj;
  });

  res.json({
    success: true,
    drugs: enriched,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/**
 * GET /api/drugs/low-stock
 * All roles — Drugs where quantityInStock <= minimumStockLevel (and > 0).
 */
const getLowStockDrugs = asyncHandler(async (req, res) => {
  const drugs = await Drug.find({
    isActive: true,
    $expr: { $and: [{ $gt: ['$quantityInStock', 0] }, { $lte: ['$quantityInStock', '$minimumStockLevel'] }] },
  })
    .populate('category', 'name')
    .populate('supplier', 'name phone email')
    .sort({ quantityInStock: 1 });

  res.json({ success: true, count: drugs.length, drugs });
});

/**
 * GET /api/drugs/expiring
 * All roles — Drugs expiring within a given number of days (default 30, supports 60, 90).
 * Query: ?days=30
 */
const getExpiringDrugs = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const now = new Date();
  const future = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const drugs = await Drug.find({
    isActive: true,
    expiryDate: { $gt: now, $lte: future },
  })
    .populate('supplier', 'name phone')
    .sort({ expiryDate: 1 });

  res.json({ success: true, days, count: drugs.length, drugs });
});

/**
 * GET /api/drugs/expired
 * All roles — Drugs where expiryDate has already passed.
 */
const getExpiredDrugs = asyncHandler(async (req, res) => {
  const drugs = await Drug.find({
    isActive: true,
    expiryDate: { $lt: new Date() },
  })
    .populate('supplier', 'name phone')
    .sort({ expiryDate: 1 });

  res.json({ success: true, count: drugs.length, drugs });
});

/**
 * GET /api/drugs/:id
 * All roles — Full detail of a single drug with stock movement and dispensing history.
 */
const getDrugById = asyncHandler(async (req, res) => {
  const drug = await Drug.findById(req.params.id)
    .populate('category', 'name description')
    .populate('supplier', 'name phone email address contactPerson')
    .populate('addedBy', 'fullName');

  if (!drug) {
    res.status(404);
    throw new Error('Drug not found');
  }

  // Fetch recent stock movements for this drug
  const stockMovements = await StockMovement.find({ drug: drug._id })
    .populate('performedBy', 'fullName')
    .populate('supplier', 'name')
    .sort({ date: -1 })
    .limit(20);

  // Fetch recent dispensing records for this drug
  const dispensingRecords = await DispensingRecord.find({ 'items.drug': drug._id })
    .populate('dispensedBy', 'fullName')
    .sort({ date: -1 })
    .limit(20);

  // Compute stock status
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  let stockStatus = 'In Stock';
  if (drug.expiryDate && drug.expiryDate < now) stockStatus = 'Expired';
  else if (drug.quantityInStock === 0) stockStatus = 'Out of Stock';
  else if (drug.quantityInStock <= drug.minimumStockLevel) stockStatus = 'Low Stock';
  else if (drug.expiryDate && drug.expiryDate <= in30Days) stockStatus = 'Expiring Soon';

  res.json({
    success: true,
    drug: { ...drug.toObject(), stockStatus },
    stockMovements,
    dispensingRecords,
  });
});

/**
 * PUT /api/drugs/:id
 * Admin and Pharmacist — Update drug details.
 */
const updateDrug = asyncHandler(async (req, res) => {
  const drug = await Drug.findById(req.params.id);

  if (!drug) {
    res.status(404);
    throw new Error('Drug not found');
  }

  const updatableFields = [
    'name', 'genericName', 'brand', 'category', 'supplier',
    'dosageForm', 'strength', 'unit', 'unitPrice', 'sellingPrice',
    'minimumStockLevel', 'expiryDate', 'manufacturingDate',
    'batchNumber', 'storageCondition', 'description',
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      drug[field] = req.body[field];
    }
  });

  const updated = await drug.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Update Drug',
    targetModel: 'Drug',
    targetId: drug._id,
    details: `Updated drug: ${updated.name} (${updated.drugCode})`,
    ipAddress: req.ip,
  });

  const populated = await Drug.findById(updated._id)
    .populate('category', 'name')
    .populate('supplier', 'name phone');

  res.json({ success: true, drug: populated });
});

/**
 * DELETE /api/drugs/:id
 * Admin only — Soft delete by setting isActive to false.
 */
const deleteDrug = asyncHandler(async (req, res) => {
  const drug = await Drug.findById(req.params.id);

  if (!drug) {
    res.status(404);
    throw new Error('Drug not found');
  }

  drug.isActive = false;
  await drug.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Deactivate Drug',
    targetModel: 'Drug',
    targetId: drug._id,
    details: `Deactivated drug: ${drug.name} (${drug.drugCode})`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Drug deactivated successfully' });
});

export {
  createDrug, getDrugs, getLowStockDrugs,
  getExpiringDrugs, getExpiredDrugs, getDrugById,
  updateDrug, deleteDrug,
};
