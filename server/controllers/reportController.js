import asyncHandler from 'express-async-handler';
import Drug from '../models/Drug.js';
import StockMovement from '../models/StockMovement.js';
import DispensingRecord from '../models/DispensingRecord.js';
import {
  generateInventoryReport, generateDispensingReport,
  generateStockMovementReport,
} from '../utils/pdfGenerator.js';

/**
 * GET /api/reports/summary
 * Admin and Manager — Dashboard metric counters.
 * Returns: total drugs, low stock count, expired count,
 *          today's dispensing count, today's dispensing revenue, total stock value.
 */
const getSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const [
    totalDrugs,
    lowStockCount,
    expiredCount,
    todayDispensings,
    totalStockValueResult,
  ] = await Promise.all([
    Drug.countDocuments({ isActive: true }),

    // Drugs where 0 < quantityInStock <= minimumStockLevel
    Drug.countDocuments({
      isActive: true,
      $expr: { $and: [{ $gt: ['$quantityInStock', 0] }, { $lte: ['$quantityInStock', '$minimumStockLevel'] }] },
    }),

    // Drugs past their expiry date
    Drug.countDocuments({ isActive: true, expiryDate: { $lt: now } }),

    // Today's dispensing transactions
    DispensingRecord.aggregate([
      { $match: { date: { $gte: todayStart, $lt: todayEnd } } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),

    // Total inventory value = sum of (quantityInStock × unitPrice) for all active drugs
    Drug.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ['$quantityInStock', '$unitPrice'] } },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    summary: {
      totalDrugs,
      lowStockCount,
      expiredCount,
      todayDispensings: todayDispensings[0]?.count || 0,
      todayRevenue: todayDispensings[0]?.revenue || 0,
      totalStockValue: totalStockValueResult[0]?.totalValue || 0,
    },
  });
});

/**
 * GET /api/reports/stock-value
 * Returns total inventory value broken down by category.
 */
const getStockValue = asyncHandler(async (req, res) => {
  const result = await Drug.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: null,
        totalValue: { $sum: { $multiply: ['$quantityInStock', '$unitPrice'] } },
        totalSellingValue: { $sum: { $multiply: ['$quantityInStock', '$sellingPrice'] } },
        drugCount: { $sum: 1 },
        totalUnits: { $sum: '$quantityInStock' },
      },
    },
  ]);

  res.json({
    success: true,
    stockValue: result[0] || { totalValue: 0, totalSellingValue: 0, drugCount: 0, totalUnits: 0 },
  });
});

/**
 * GET /api/reports/dispensing-by-day
 * Returns dispensing transactions grouped by day for the last 30 days.
 */
const getDispensingByDay = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const result = await DispensingRecord.aggregate([
    { $match: { date: { $gte: startDate } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        count: { $sum: 1 },
        revenue: { $sum: '$totalAmount' },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { date: '$_id', count: 1, revenue: 1, _id: 0 } },
  ]);

  res.json({ success: true, days, data: result });
});

/**
 * GET /api/reports/top-dispensed
 * Returns the top N most dispensed drugs (default 10).
 */
const getTopDispensed = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 10;

  const result = await DispensingRecord.aggregate([
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.drug',
        drugName: { $first: '$items.drugName' },
        totalQuantity: { $sum: '$items.quantity' },
        totalRevenue: { $sum: '$items.totalPrice' },
        timesDispensed: { $sum: 1 },
      },
    },
    { $sort: { totalQuantity: -1 } },
    { $limit: limit },
  ]);

  res.json({ success: true, topDispensed: result });
});

/**
 * GET /api/reports/category-breakdown
 * Returns drug count and stock value per category.
 */
const getCategoryBreakdown = asyncHandler(async (req, res) => {
  const result = await Drug.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$category',
        drugCount: { $sum: 1 },
        totalStock: { $sum: '$quantityInStock' },
        totalValue: { $sum: { $multiply: ['$quantityInStock', '$unitPrice'] } },
        totalSellingValue: { $sum: { $multiply: ['$quantityInStock', '$sellingPrice'] } },
      },
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        categoryId: '$_id',
        categoryName: '$category.name',
        drugCount: 1,
        totalStock: 1,
        totalValue: 1,
        totalSellingValue: 1,
      },
    },
    { $sort: { totalValue: -1 } },
  ]);

  res.json({ success: true, categories: result });
});

/**
 * GET /api/reports/expiry-report
 * Full expiry status report: expired + expiring within 30/60/90 days.
 */
const getExpiryReport = asyncHandler(async (req, res) => {
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const [expired, expiring30, expiring60, expiring90] = await Promise.all([
    Drug.find({ isActive: true, expiryDate: { $lt: now } })
      .populate('supplier', 'name phone')
      .sort({ expiryDate: 1 }),
    Drug.find({ isActive: true, expiryDate: { $gt: now, $lte: in30Days } })
      .populate('supplier', 'name phone')
      .sort({ expiryDate: 1 }),
    Drug.find({ isActive: true, expiryDate: { $gt: in30Days, $lte: in60Days } })
      .populate('supplier', 'name phone')
      .sort({ expiryDate: 1 }),
    Drug.find({ isActive: true, expiryDate: { $gt: in60Days, $lte: in90Days } })
      .populate('supplier', 'name phone')
      .sort({ expiryDate: 1 }),
  ]);

  res.json({
    success: true,
    expired: { count: expired.length, drugs: expired },
    expiring30Days: { count: expiring30.length, drugs: expiring30 },
    expiring60Days: { count: expiring60.length, drugs: expiring60 },
    expiring90Days: { count: expiring90.length, drugs: expiring90 },
  });
});

// ─── PDF Export Routes ───────────────────────────────────────────────────────

/**
 * GET /api/reports/export/inventory
 * Export full inventory as PDF.
 */
const exportInventoryPDF = asyncHandler(async (req, res) => {
  const drugs = await Drug.find({ isActive: true })
    .populate('category', 'name')
    .populate('supplier', 'name')
    .sort({ name: 1 });

  const totalValue = drugs.reduce((sum, d) => sum + d.quantityInStock * d.unitPrice, 0);
  const lowStockCount = drugs.filter((d) => d.quantityInStock > 0 && d.quantityInStock <= d.minimumStockLevel).length;
  const expiredCount = drugs.filter((d) => d.expiryDate && d.expiryDate < new Date()).length;

  const pdfBuffer = await generateInventoryReport(drugs, {
    totalDrugs: drugs.length,
    totalValue,
    lowStockCount,
    expiredCount,
  });

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="inventory-report-${new Date().toISOString().split('T')[0]}.pdf"`,
    'Content-Length': pdfBuffer.length,
  });

  res.send(pdfBuffer);
});

/**
 * GET /api/reports/export/dispensing
 * Export dispensing report as PDF for a date range.
 * Query: startDate, endDate
 */
const exportDispensingPDF = asyncHandler(async (req, res) => {
  const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();
  const startDate = req.query.startDate
    ? new Date(req.query.startDate)
    : new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);

  endDate.setHours(23, 59, 59, 999);

  const records = await DispensingRecord.find({ date: { $gte: startDate, $lte: endDate } })
    .populate('dispensedBy', 'fullName')
    .sort({ date: -1 });

  const totalRevenue = records.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

  const pdfBuffer = await generateDispensingReport(records, { startDate, endDate }, {
    totalRevenue,
    totalTransactions: records.length,
  });

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="dispensing-report-${startDate.toISOString().split('T')[0]}-to-${endDate.toISOString().split('T')[0]}.pdf"`,
    'Content-Length': pdfBuffer.length,
  });

  res.send(pdfBuffer);
});

/**
 * GET /api/reports/export/stock-movement
 * Export stock movement log as PDF for a date range.
 */
const exportStockMovementPDF = asyncHandler(async (req, res) => {
  const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();
  const startDate = req.query.startDate
    ? new Date(req.query.startDate)
    : new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);

  endDate.setHours(23, 59, 59, 999);

  const movements = await StockMovement.find({ date: { $gte: startDate, $lte: endDate } })
    .populate('drug', 'name drugCode')
    .populate('performedBy', 'fullName')
    .sort({ date: -1 });

  const pdfBuffer = await generateStockMovementReport(movements, { startDate, endDate });

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="stock-movement-report-${startDate.toISOString().split('T')[0]}.pdf"`,
    'Content-Length': pdfBuffer.length,
  });

  res.send(pdfBuffer);
});

export {
  getSummary, getStockValue, getDispensingByDay,
  getTopDispensed, getCategoryBreakdown, getExpiryReport,
  exportInventoryPDF, exportDispensingPDF, exportStockMovementPDF,
};
