import Drug from '../models/Drug.js';
import User from '../models/User.js';
import { sendLowStockAlert, sendOutOfStockAlert } from '../config/email.js';

/**
 * Check Stock and Expiry Alerts
 *
 * This function is called after every stock-affecting operation:
 *   - Dispensing (Stock Out)
 *   - Stock In
 *   - Stock Adjustment
 *   - Damage Write-Off
 *
 * It checks the drug's current quantity against its minimumStockLevel
 * and triggers email notifications to admin and manager users.
 *
 * Alert conditions:
 *   1. quantityInStock === 0        → Out of Stock (critical)
 *   2. quantityInStock <= minimumStockLevel  → Low Stock (warning)
 *   3. expiryDate <= today           → Expired (critical)
 *   4. expiryDate <= today + 30 days → Expiring Soon (warning)
 *
 * @param {string} drugId - MongoDB ObjectId of the drug to check
 * @returns {Object} { alertsTriggered: boolean, conditions: string[] }
 */
const checkStockAlerts = async (drugId) => {
  const conditions = [];
  let alertsTriggered = false;

  try {
    const drug = await Drug.findById(drugId).populate('supplier', 'name phone email');

    if (!drug) {
      console.warn(`checkStockAlerts: Drug ${drugId} not found`);
      return { alertsTriggered: false, conditions: [] };
    }

    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // --- Stock Level Checks ---

    // Critical: Out of Stock
    if (drug.quantityInStock === 0) {
      conditions.push('out-of-stock');
      alertsTriggered = true;

      // Notify admin and manager users immediately
      const recipients = await User.find({
        role: { $in: ['admin', 'manager'] },
        isActive: true,
      });

      for (const user of recipients) {
        try {
          await sendOutOfStockAlert(user.email, {
            drugName: drug.name,
            drugCode: drug.drugCode,
            minimumLevel: drug.minimumStockLevel,
          });
        } catch (emailErr) {
          console.error(`Failed to send out-of-stock email to ${user.email}:`, emailErr.message);
        }
      }
    }

    // Warning: Below minimum stock level
    if (drug.quantityInStock > 0 && drug.quantityInStock <= drug.minimumStockLevel) {
      conditions.push('low-stock');
      alertsTriggered = true;

      const recipients = await User.find({
        role: { $in: ['admin', 'manager'] },
        isActive: true,
      });

      for (const user of recipients) {
        try {
          await sendLowStockAlert(user.email, {
            drugName: drug.name,
            drugCode: drug.drugCode,
            currentStock: drug.quantityInStock,
            minimumLevel: drug.minimumStockLevel,
            supplier: drug.supplier,
          });
        } catch (emailErr) {
          console.error(`Failed to send low-stock email to ${user.email}:`, emailErr.message);
        }
      }
    }

    // --- Expiry Checks ---

    // Critical: Already expired
    if (drug.expiryDate && drug.expiryDate <= now) {
      conditions.push('expired');
      alertsTriggered = true;
    }

    // Warning: Expiring within 30 days
    if (
      drug.expiryDate &&
      drug.expiryDate > now &&
      drug.expiryDate <= in30Days
    ) {
      conditions.push('expiring-soon');
      alertsTriggered = true;
    }

    return { alertsTriggered, conditions };
  } catch (error) {
    console.error('Error checking stock alerts:', error.message);
    return { alertsTriggered: false, conditions: [], error: error.message };
  }
};

export default checkStockAlerts;
