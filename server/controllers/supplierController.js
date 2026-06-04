import asyncHandler from 'express-async-handler';
import Supplier from '../models/Supplier.js';
import Drug from '../models/Drug.js';
import AuditLog from '../models/AuditLog.js';

/**
 * POST /api/suppliers
 * Admin and Pharmacist — Add a new supplier to the system.
 */
const createSupplier = asyncHandler(async (req, res) => {
  const { name, contactPerson, phone, email, address, notes } = req.body;

  if (!name || !name.trim()) {
    res.status(400);
    throw new Error('Supplier name is required');
  }

  if (!phone) {
    res.status(400);
    throw new Error('Supplier phone number is required');
  }

  const supplier = await Supplier.create({
    name: name.trim(),
    contactPerson,
    phone,
    email,
    address,
    notes,
    createdBy: req.user._id,
  });

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Create Supplier',
    targetModel: 'Supplier',
    targetId: supplier._id,
    details: `Created supplier: ${supplier.name} (${supplier.phone})`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, supplier });
});

/**
 * GET /api/suppliers
 * All authenticated users — List all suppliers with drug counts.
 * Supports search by name or contact person.
 */
const getSuppliers = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.search) {
    const searchRegex = new RegExp(req.query.search, 'i');
    filter.$or = [
      { name: searchRegex },
      { contactPerson: searchRegex },
    ];
  }

  if (req.query.isActive === 'true') filter.isActive = true;
  if (req.query.isActive === 'false') filter.isActive = false;

  const suppliers = await Supplier.find(filter).sort({ name: 1 });

  // Attach drug count for each supplier
  const suppliersWithCount = await Promise.all(
    suppliers.map(async (sup) => {
      const drugCount = await Drug.countDocuments({ supplier: sup._id, isActive: true });
      return { ...sup.toObject(), drugCount };
    })
  );

  res.json({ success: true, suppliers: suppliersWithCount });
});

/**
 * GET /api/suppliers/:id
 * All authenticated users — Get a single supplier with the list of drugs they supply.
 */
const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);

  if (!supplier) {
    res.status(404);
    throw new Error('Supplier not found');
  }

  const drugs = await Drug.find({ supplier: supplier._id, isActive: true })
    .populate('category', 'name')
    .select('name drugCode strength dosageForm quantityInStock unitPrice sellingPrice');

  res.json({ success: true, supplier: { ...supplier.toObject(), drugs } });
});

/**
 * PUT /api/suppliers/:id
 * Admin and Pharmacist — Update supplier details.
 */
const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);

  if (!supplier) {
    res.status(404);
    throw new Error('Supplier not found');
  }

  const { name, contactPerson, phone, email, address, notes, isActive } = req.body;

  if (name !== undefined) supplier.name = name.trim();
  if (contactPerson !== undefined) supplier.contactPerson = contactPerson;
  if (phone !== undefined) supplier.phone = phone;
  if (email !== undefined) supplier.email = email;
  if (address !== undefined) supplier.address = address;
  if (notes !== undefined) supplier.notes = notes;
  if (isActive !== undefined) supplier.isActive = isActive;

  const updated = await supplier.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Update Supplier',
    targetModel: 'Supplier',
    targetId: supplier._id,
    details: `Updated supplier: ${updated.name}`,
    ipAddress: req.ip,
  });

  res.json({ success: true, supplier: updated });
});

/**
 * DELETE /api/suppliers/:id
 * Admin only — Soft-delete a supplier by setting isActive to false.
 * Prevents deletion if the supplier has active drugs assigned.
 */
const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);

  if (!supplier) {
    res.status(404);
    throw new Error('Supplier not found');
  }

  // Warn if drugs are still linked to this supplier
  const drugCount = await Drug.countDocuments({ supplier: supplier._id, isActive: true });
  if (drugCount > 0) {
    res.status(400);
    throw new Error(
      `Cannot deactivate "${supplier.name}" — ${drugCount} active drug(s) are linked to this supplier. ` +
      'Reassign those drugs to a different supplier first.'
    );
  }

  supplier.isActive = false;
  await supplier.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Deactivate Supplier',
    targetModel: 'Supplier',
    targetId: supplier._id,
    details: `Deactivated supplier: ${supplier.name}`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Supplier deactivated successfully' });
});

export { createSupplier, getSuppliers, getSupplierById, updateSupplier, deleteSupplier };
