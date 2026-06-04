import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { sendWelcomeEmail } from '../config/email.js';

/**
 * Helper: filter out password and sensitive fields from user documents.
 */
const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  phone: user.phone,
  isActive: user.isActive,
  profileImage: user.profileImage,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * POST /api/users
 * Admin only — Create a new staff account.
 * Assigns a temporary password which the user should change on first login.
 * Sends a welcome email with login instructions.
 */
const createUser = asyncHandler(async (req, res) => {
  const { fullName, email, password, role, phone } = req.body;

  if (!fullName || !email || !password || !role) {
    res.status(400);
    throw new Error('Please provide fullName, email, password, and role');
  }

  if (!['admin', 'pharmacist', 'manager'].includes(role)) {
    res.status(400);
    throw new Error('Role must be one of: admin, pharmacist, manager');
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    res.status(400);
    throw new Error('A user with this email already exists');
  }

  const user = await User.create({
    fullName,
    email,
    password,
    role,
    phone,
  });

  // Send welcome email with temporary password
  try {
    await sendWelcomeEmail(user.email, {
      fullName: user.fullName,
      tempPassword: password,
      role: user.role,
    });
  } catch (emailErr) {
    console.error('Welcome email failed:', emailErr.message);
    // Non-blocking — account creation succeeds even if email fails
  }

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Create User',
    targetModel: 'User',
    targetId: user._id,
    details: `Created ${role} user: ${fullName} (${email})`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    user: sanitizeUser(user),
  });
});

/**
 * GET /api/users
 * Admin only — List all staff accounts with pagination and search.
 * Supports filtering by role, status, and searching by name/email.
 */
const getUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = {};

  // Search by name or email
  if (req.query.search) {
    const searchRegex = new RegExp(req.query.search, 'i');
    filter.$or = [
      { fullName: searchRegex },
      { email: searchRegex },
    ];
  }

  // Filter by role
  if (req.query.role && ['admin', 'pharmacist', 'manager'].includes(req.query.role)) {
    filter.role = req.query.role;
  }

  // Filter by active status
  if (req.query.isActive === 'true') filter.isActive = true;
  if (req.query.isActive === 'false') filter.isActive = false;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select('-password'),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    users: users.map(sanitizeUser),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * GET /api/users/:id
 * Admin only — Get a single user's full details.
 */
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.json({ success: true, user: sanitizeUser(user) });
});

/**
 * PUT /api/users/:id
 * Admin only — Update a user's details (name, email, role, phone, active status).
 * Does NOT change password — that is done by the user themselves via profile update.
 */
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Prevent admin from removing their own admin role (safety check)
  if (req.params.id === req.user._id.toString() && req.body.role && req.body.role !== 'admin') {
    res.status(400);
    throw new Error('You cannot change your own role from admin');
  }

  const { fullName, email, role, phone, isActive } = req.body;

  if (fullName !== undefined) user.fullName = fullName;
  if (email !== undefined) user.email = email;
  if (role !== undefined) {
    if (!['admin', 'pharmacist', 'manager'].includes(role)) {
      res.status(400);
      throw new Error('Role must be one of: admin, pharmacist, manager');
    }
    user.role = role;
  }
  if (phone !== undefined) user.phone = phone;
  if (isActive !== undefined) user.isActive = isActive;

  const updatedUser = await user.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Update User',
    targetModel: 'User',
    targetId: user._id,
    details: `Updated user ${updatedUser.fullName}: role=${role || 'unchanged'}, active=${isActive !== undefined ? isActive : 'unchanged'}`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'User updated successfully',
    user: sanitizeUser(updatedUser),
  });
});

/**
 * DELETE /api/users/:id
 * Admin only — Soft-delete a user by setting isActive to false.
 * No hard deletes — preserves data integrity for audit trails.
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Prevent admin from deactivating themselves
  if (req.params.id === req.user._id.toString()) {
    res.status(400);
    throw new Error('You cannot deactivate your own account');
  }

  user.isActive = false;
  await user.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Deactivate User',
    targetModel: 'User',
    targetId: user._id,
    details: `Deactivated user ${user.fullName} (${user.email})`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'User deactivated successfully' });
});

export { createUser, getUsers, getUserById, updateUser, deleteUser };
