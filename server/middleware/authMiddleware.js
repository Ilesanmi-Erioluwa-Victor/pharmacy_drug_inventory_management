import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/User.js';

/**
 * Authentication Middleware
 *
 * Security Workflow (for defense presentation):
 * 1. Client sends JWT in the Authorization header as "Bearer <token>"
 * 2. This middleware extracts the token and verifies it using the secret from .env
 * 3. If valid, it decodes the payload (userId, role) and attaches the full user document to req.user
 * 4. If invalid/expired/missing, it returns a 401 Unauthorized response
 * 5. Every protected API route uses this middleware before the controller
 *
 * JWT Structure:
 *   Header:  { alg: "HS256", typ: "JWT" }
 *   Payload: { id: <user._id>, role: <user.role>, iat, exp }
 *   Verify:  HMAC-SHA256 with JWT_SECRET from environment
 */

const authMiddleware = asyncHandler(async (req, res, next) => {
  let token;

  // Check if the Authorization header exists and starts with "Bearer"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Extract the token part after "Bearer "
      token = req.headers.authorization.split(' ')[1];

      // Verify the token using the secret key
      // If the token is expired or tampered with, jwt.verify() throws
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Attach the full user document (excluding password) to the request
      // This allows downstream controllers to access req.user.id, req.user.role, etc.
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        res.status(401);
        throw new Error('User belonging to this token no longer exists');
      }

      if (!req.user.isActive) {
        res.status(401);
        throw new Error('Account has been deactivated. Contact administrator.');
      }

      next();
    } catch (error) {
      // Token verification failed — distinguish between expiry and tampering
      res.status(401);

      if (error.name === 'TokenExpiredError') {
        throw new Error('Session expired. Please log in again.');
      } else if (error.name === 'JsonWebTokenError') {
        throw new Error('Invalid token. Authentication failed.');
      } else if (error.name === 'NotBeforeError') {
        throw new Error('Token not yet active.');
      } else {
        throw new Error('Not authorized — ' + error.message);
      }
    }
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorized — no token provided. Include a Bearer token in the Authorization header.');
  }
});

export default authMiddleware;
