/**
 * Global Express Error Handlers
 *
 * Defense Explanation:
 * Express allows centralized error handling via middleware with four parameters.
 * These two functions (notFound + errorHandler) are registered last in the
 * middleware chain so any error thrown or passed via next(err) is caught here.
 *
 * Workflow:
 * 1. If a route is not matched, notFound creates a 404 error and forwards it
 * 2. errorHandler catches all errors and returns a consistent JSON response
 * 3. Mongoose-specific errors (CastError, ValidationError, duplicate key)
 *    are translated into user-friendly messages before responding
 * 4. Stack traces are hidden in production for security
 */

/**
 * 404 Handler — catches requests to undefined routes
 * Creates an error with the unmatched URL for debugging
 */
const notFound = (req, res, next) => {
  const error = new Error(`Not Found — ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * Central Error Handler
 *
 * Handles:
 * - Generic errors (explicitly thrown with res.status)
 * - Mongoose CastError (invalid ObjectId format)
 * - Mongoose ValidationError (schema validation failures)
 * - MongoDB duplicate key error (code 11000, unique constraint violations)
 * - JWT errors (handled in authMiddleware but caught here as fallback)
 *
 * Security note: Stack traces are only sent in development;
 * in production, only the message is exposed to prevent information leakage.
 */
const errorHandler = (err, req, res, next) => {
  // Use the response status code if set; otherwise default to 500
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;

  // --- Mongoose Bad ObjectId (e.g. invalid drug ID in URL) ---
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 404;
    message = 'Resource not found — invalid ID format';
  }

  // --- Mongoose Validation Error (e.g. missing required field) ---
  if (err.name === 'ValidationError') {
    statusCode = 400;
    // Collect all individual validation messages into one string
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  // --- MongoDB Duplicate Key Error (e.g. duplicate drug code or email) ---
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    message = `Duplicate value for "${field}": "${value}". Please use another value.`;
  }

  // --- Mongoose Document not found (e.g. findById returned null) ---
  if (err.name === 'DocumentNotFoundError') {
    statusCode = 404;
    message = 'Resource not found';
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Stack trace is valuable for debugging but must not leak in production
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};

export { notFound, errorHandler };
