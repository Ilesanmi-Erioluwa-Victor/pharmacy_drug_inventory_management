import checkStockAlerts from '../utils/checkStockAlerts.js';

/**
 * Alert Middleware
 *
 * This middleware runs automatically after any stock-modifying operation
 * (dispensing, stock in, adjustment, write-off). It calls checkStockAlerts()
 * which evaluates the drug's current stock and expiry status and triggers
 * email notifications if thresholds are breached.
 *
 * Usage: Chain this after the controller in routes that modify stock:
 *   router.post('/dispense', auth, roleMiddleware('admin', 'pharmacist'), dispenseDrug, alertMiddleware);
 *
 * The drug ID to check is obtained from res.locals.checkedDrugId,
 * which must be set by the preceding controller.
 *
 * This decouples the alert logic from the business logic of each controller.
 */

const alertMiddleware = async (req, res, next) => {
  try {
    // The preceding controller must set the drug ID(s) to check
    const drugIds = res.locals.checkedDrugIds || [];

    if (drugIds.length === 0) {
      // No drugs to check — silently pass through
      return next();
    }

    // Run alert checks for each affected drug
    const results = [];

    for (const drugId of drugIds) {
      const result = await checkStockAlerts(drugId);
      results.push({ drugId, ...result });
    }

    // Attach alert results to the response for potential frontend consumption
    res.locals.alertResults = results;

    next();
  } catch (error) {
    // Log the error but don't crash the request — the main operation succeeded
    console.error('Alert middleware error:', error.message);
    next();
  }
};

export default alertMiddleware;
