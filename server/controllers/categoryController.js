import asyncHandler from 'express-async-handler';
import Category from '../models/Category.js';
import Drug from '../models/Drug.js';
import AuditLog from '../models/AuditLog.js';

/**
 * POST /api/categories
 * Admin only — Create a new drug category (e.g. Antibiotics, Analgesics).
 */
const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name || !name.trim()) {
    res.status(400);
    throw new Error('Category name is required');
  }

  const existing = await Category.findOne({ name: name.trim() });
  if (existing) {
    res.status(400);
    throw new Error(`Category "${name}" already exists`);
  }

  const category = await Category.create({
    name: name.trim(),
    description,
    createdBy: req.user._id,
  });

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Create Category',
    targetModel: 'Category',
    targetId: category._id,
    details: `Created category: ${category.name}`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, category });
});

/**
 * GET /api/categories
 * All authenticated users — List all categories with drug counts.
 */
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });

  // Attach drug count per category for the UI table
  const categoriesWithCount = await Promise.all(
    categories.map(async (cat) => {
      const drugCount = await Drug.countDocuments({ category: cat._id, isActive: true });
      return { ...cat.toObject(), drugCount };
    })
  );

  res.json({ success: true, categories: categoriesWithCount });
});

/**
 * GET /api/categories/:id
 * All authenticated users — Get a single category with its drugs.
 */
const getCategoryById = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    res.status(404);
    throw new Error('Category not found');
  }

  const drugs = await Drug.find({ category: category._id, isActive: true })
    .populate('supplier', 'name')
    .select('name drugCode strength quantityInStock sellingPrice');

  res.json({ success: true, category: { ...category.toObject(), drugs } });
});

/**
 * PUT /api/categories/:id
 * Admin only — Update category name or description.
 */
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    res.status(404);
    throw new Error('Category not found');
  }

  const { name, description } = req.body;

  if (name !== undefined) {
    const trimmed = name.trim();
    const duplicate = await Category.findOne({ name: trimmed, _id: { $ne: category._id } });
    if (duplicate) {
      res.status(400);
      throw new Error(`Category "${trimmed}" already exists`);
    }
    category.name = trimmed;
  }

  if (description !== undefined) {
    category.description = description;
  }

  const updated = await category.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Update Category',
    targetModel: 'Category',
    targetId: category._id,
    details: `Updated category: ${updated.name}`,
    ipAddress: req.ip,
  });

  res.json({ success: true, category: updated });
});

/**
 * DELETE /api/categories/:id
 * Admin only — Delete a category. Protected against deletion of categories
 * that still have active drugs assigned to them.
 */
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    res.status(404);
    throw new Error('Category not found');
  }

  // Prevent deletion if drugs are still assigned to this category
  const drugCount = await Drug.countDocuments({ category: category._id, isActive: true });
  if (drugCount > 0) {
    res.status(400);
    throw new Error(
      `Cannot delete "${category.name}" — ${drugCount} active drug(s) are assigned to this category. ` +
      'Reassign or deactivate those drugs first.'
    );
  }

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Delete Category',
    targetModel: 'Category',
    targetId: category._id,
    details: `Deleted category: ${category.name}`,
    ipAddress: req.ip,
  });

  await Category.findByIdAndDelete(category._id);

  res.json({ success: true, message: 'Category deleted successfully' });
});

export { createCategory, getCategories, getCategoryById, updateCategory, deleteCategory };
