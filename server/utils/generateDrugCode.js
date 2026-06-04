import Drug from '../models/Drug.js';

/**
 * Generate Sequential Drug Code
 *
 * Format: DRG-NNNN (e.g. DRG-0001, DRG-0042)
 *
 * Logic:
 * 1. Find the drug with the highest numeric drugCode in the database
 * 2. Extract the numeric part and increment by 1
 * 3. Pad with leading zeros to maintain 4-digit format
 * 4. If no drugs exist yet, start at DRG-0001
 *
 * This ensures codes are sequential and never duplicated.
 */
const generateDrugCode = async () => {
  try {
    // Find the last drug sorted by drugCode in descending order
    // The regex matches any drugCode starting with "DRG-" followed by digits
    const lastDrug = await Drug.findOne({
      drugCode: { $regex: /^DRG-\d+$/ },
    }).sort({ drugCode: -1 });

    let nextNumber = 1;

    if (lastDrug) {
      // Extract the numeric suffix (e.g., "0042" from "DRG-0042")
      const parts = lastDrug.drugCode.split('-');
      if (parts.length === 2) {
        const num = parseInt(parts[1], 10);
        if (!isNaN(num)) {
          nextNumber = num + 1;
        }
      }
    }

    // Pad with zeros to 4 digits and prefix with "DRG-"
    const drugCode = `DRG-${String(nextNumber).padStart(4, '0')}`;
    return drugCode;
  } catch (error) {
    console.error('Error generating drug code:', error.message);
    throw new Error('Failed to generate drug code');
  }
};

export default generateDrugCode;
