/**
 * Role-Based Access Control (RBAC) Middleware
 *
 * Defense Explanation:
 * After authMiddleware confirms the user is authenticated,
 * roleMiddleware restricts access based on the user's role field.
 *
 * Usage:
 *   router.get('/report', authMiddleware, roleMiddleware('admin', 'manager'), controller)
 *
 * The middleware accepts one or more role strings. If the authenticated
 * user's role is not in the permitted list, a 403 Forbidden response is returned.
 *
 * Role Hierarchy in this system:
 *   admin      — Full system access (manage users, audit logs, settings, everything)
 *   pharmacist — Inventory operations (add/edit drugs, stock in, dispense)
 *   manager    — Read-only analytics (reports, dashboards, alerts view)
 *
 * The permission matrix is documented in the project README and the
 * roleMiddleware function is the gatekeeper that enforces it at the API layer.
 */

/**
 * Factory function that returns a middleware function for the given roles.
 * @param  {...string} roles - One or more permitted role names (e.g. 'admin', 'pharmacist')
 * @returns {Function} Express middleware
 */
const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    // req.user is attached by authMiddleware running before this
    if (!req.user) {
      res.status(401);
      throw new Error('Authentication required before role check');
    }

    // Check if the user's role is included in the permitted roles array
    if (!roles.includes(req.user.role)) {
      res.status(403);
      throw new Error(
        `Forbidden: Role "${req.user.role}" is not authorized to access this resource. ` +
        `Required roles: ${roles.join(', ')}. ` +
        `Contact your administrator if you need elevated permissions.`
      );
    }

    next();
  };
};

export default roleMiddleware;
