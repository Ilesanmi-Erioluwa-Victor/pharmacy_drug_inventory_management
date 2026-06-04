import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import generateToken from '../utils/generateToken.js';
import { sendPasswordResetEmail } from '../config/email.js';

/**
 * POST /api/auth/login
 * Authenticate user with email and password, return JWT + user data.
 *
 * Defense workflow:
 * 1. Find user by email (case-insensitive)
 * 2. Check if the account is active
 * 3. Compare plaintext password against bcrypt hash using the model method
 * 4. If match, generate a signed JWT and return user info (without password)
 * 5. Log the login event to the audit trail
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  if (!user.isActive) {
    res.status(401);
    throw new Error('Account has been deactivated. Contact your administrator.');
  }

  const isMatch = await user.matchPassword(password);

  if (!isMatch) {
    // Log failed login attempt for security monitoring
    await AuditLog.create({
      performedBy: user._id,
      action: 'Login Failed',
      targetModel: 'User',
      targetId: user._id,
      details: `Failed login attempt for ${email}`,
      ipAddress: req.ip,
    });

    res.status(401);
    throw new Error('Invalid email or password');
  }

  // Generate JWT with user ID and role in the payload
  const token = generateToken(user._id, user.role);

  await AuditLog.create({
    performedBy: user._id,
    action: 'Login',
    targetModel: 'User',
    targetId: user._id,
    details: `User ${user.fullName} (${user.role}) logged in`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    token,
    user: {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
      profileImage: user.profileImage,
    },
  });
});

/**
 * GET /api/auth/me
 * Return the currently authenticated user's profile.
 * Protected by authMiddleware — req.user is already attached.
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.json({
    success: true,
    user: {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
      profileImage: user.profileImage,
      createdAt: user.createdAt,
    },
  });
});

/**
 * POST /api/auth/forgot-password
 * Accept an email address, generate a secure random reset token,
 * store its hash on the user document with a 1-hour expiry, then
 * send the reset link via Nodemailer.
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    res.status(400);
    throw new Error('Please provide your email address');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  // Always return success even if email not found — prevents email enumeration
  if (!user) {
    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
    return;
  }

  // Generate a cryptographically secure random token
  const resetToken = crypto.randomBytes(32).toString('hex');

  // Hash the token before storing (so the raw token is never in the DB)
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  await user.save({ validateBeforeSave: false });

  try {
    await sendPasswordResetEmail(user.email, resetToken);

    await AuditLog.create({
      performedBy: user._id,
      action: 'Password Reset Requested',
      targetModel: 'User',
      targetId: user._id,
      details: `Password reset email sent to ${user.email}`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Password reset link sent to your email.' });
  } catch (error) {
    // If email fails, clear the stored token so it cannot be used
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(500);
    throw new Error('Failed to send reset email. Please try again later.');
  }
});

/**
 * POST /api/auth/reset-password/:token
 * Validate the reset token from the URL, find the associated user,
 * and update the password. The token is compared against the stored hash.
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  // Hash the incoming token to match against the stored hash
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    res.status(400);
    throw new Error('Reset token is invalid or has expired');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  await AuditLog.create({
    performedBy: user._id,
    action: 'Password Reset Completed',
    targetModel: 'User',
    targetId: user._id,
    details: `Password reset completed for ${user.email}`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Password has been reset successfully. You can now log in.' });
});

/**
 * PUT /api/auth/profile
 * Update the authenticated user's own profile (name, phone, profileImage).
 * Password changes are handled separately.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  const { fullName, phone, currentPassword, newPassword } = req.body;

  if (fullName) user.fullName = fullName;
  if (phone !== undefined) user.phone = phone;

  // Password change requires current password verification
  if (currentPassword && newPassword) {
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      res.status(400);
      throw new Error('Current password is incorrect');
    }
    if (newPassword.length < 6) {
      res.status(400);
      throw new Error('New password must be at least 6 characters');
    }
    user.password = newPassword;
  }

  const updatedUser = await user.save();

  await AuditLog.create({
    performedBy: req.user._id,
    action: 'Profile Updated',
    targetModel: 'User',
    targetId: user._id,
    details: `${updatedUser.fullName} updated their profile`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    user: {
      _id: updatedUser._id,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      role: updatedUser.role,
      phone: updatedUser.phone,
      profileImage: updatedUser.profileImage,
    },
  });
});

export { login, getMe, forgotPassword, resetPassword, updateProfile };
