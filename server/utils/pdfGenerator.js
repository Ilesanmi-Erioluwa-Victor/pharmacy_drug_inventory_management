import PDFDocument from 'pdfkit';

/**
 * PDF Generator Utility
 *
 * Uses pdfkit to generate professional PDF documents for:
 * - Dispensing Receipts
 * - Full Inventory Reports
 * - Dispensing Reports (date range)
 * - Stock Movement Logs
 * - Expiry Reports
 * - Low Stock Reports
 *
 * Each method builds a PDFDocument, pipes it through a buffer,
 * and returns a Promise that resolves with the PDF data.
 */

/**
 * Helper: Draw the pharmacy header on every PDF page
 * Includes pharmacy name, address, phone from environment settings
 */
const addPharmacyHeader = (doc) => {
  doc
    .fontSize(20)
    .font('Helvetica-Bold')
    .text(process.env.PHARMACY_NAME || 'City Pharmacy', { align: 'center' })
    .fontSize(10)
    .font('Helvetica')
    .text(process.env.PHARMACY_ADDRESS || '', { align: 'center' })
    .text(`Phone: ${process.env.PHARMACY_PHONE || ''}`, { align: 'center' })
    .moveDown(1);

  // Horizontal line separator
  doc
    .moveTo(50, doc.y)
    .lineTo(doc.page.width - 50, doc.y)
    .strokeColor('#1B4F8A')
    .stroke()
    .moveDown(0.5);
};

/**
 * Helper: Draw table header row with column widths
 */
const addTableHeader = (doc, columns, widths, y) => {
  const startX = 50;
  let x = startX;

  doc.font('Helvetica-Bold').fontSize(9);

  columns.forEach((col, i) => {
    doc.text(col, x, y, {
      width: widths[i],
      align: i === 0 ? 'left' : 'right',
    });
    x += widths[i];
  });

  // Underline
  doc
    .moveTo(startX, y + 15)
    .lineTo(startX + widths.reduce((a, b) => a + b, 0), y + 15)
    .strokeColor('#BCC8DA')
    .stroke();

  return y + 20;
};

/**
 * Helper: Draw a table row
 */
const addTableRow = (doc, columns, widths, y, options = {}) => {
  const startX = 50;
  let x = startX;

  doc.font('Helvetica').fontSize(9);

  columns.forEach((col, i) => {
    doc.text(String(col), x, y, {
      width: widths[i],
      align: i === 0 ? 'left' : 'right',
    });
    x += widths[i];
  });

  // Alternate row background
  if (options.alternate) {
    doc
      .rect(startX, y - 2, widths.reduce((a, b) => a + b, 0), 18)
      .fillColor('#F7F9FC')
      .fill();
    // Redraw text on top of background
    x = startX;
    doc.font('Helvetica').fontSize(9);
    columns.forEach((col, i) => {
      doc.text(String(col), x, y, {
        width: widths[i],
        align: i === 0 ? 'left' : 'right',
      });
      x += widths[i];
    });
  }

  return y + 18;
};

// ─── Public Generator Functions ──────────────────────────────────────────────

/**
 * Generate a dispensing receipt PDF
 *
 * @param {Object} data - Dispensing record with populated items, user, etc.
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generateDispensingReceipt = async (data) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      addPharmacyHeader(doc);

      // Receipt Title
      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('DISPENSING RECEIPT', { align: 'center' })
        .moveDown(0.5);

      // Receipt metadata
      doc.fontSize(10).font('Helvetica');
      const metaX = 50;
      const metaWidth = doc.page.width - 100;

      doc.text(`Receipt No:    ${data.dispensingCode}`, metaX, doc.y, { width: metaWidth });
      doc.text(`Date:          ${new Date(data.date).toLocaleDateString('en-GB')}`, doc.y > 100 ? doc.y + 14 : doc.y + 14, { width: metaWidth });
      doc.text(`Time:          ${new Date(data.date).toLocaleTimeString('en-GB')}`, doc.y + 14, { width: metaWidth });
      doc.moveDown(1);

      // Patient details
      doc.font('Helvetica-Bold').text('Patient Information').font('Helvetica').moveDown(0.3);
      doc.text(`Name:          ${data.patientName}`);
      if (data.patientID) doc.text(`Patient ID:    ${data.patientID}`);
      if (data.patientPhone) doc.text(`Phone:         ${data.patientPhone}`);
      if (data.prescribedBy) doc.text(`Prescribed By: ${data.prescribedBy}`);
      doc.moveDown(1);

      // Items table
      doc.font('Helvetica-Bold').text('Dispensed Items').font('Helvetica').moveDown(0.3);

      const columns = ['Drug Name', 'Qty', 'Unit Price', 'Total'];
      const widths = [250, 60, 100, 100];

      let y = addTableHeader(doc, columns, widths, doc.y);

      data.items.forEach((item, i) => {
        const row = [
          item.drugName,
          String(item.quantity),
          `NGN ${Number(item.unitPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          `NGN ${Number(item.totalPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        ];
        y = addTableRow(doc, row, widths, y, { alternate: i % 2 === 1 });
      });

      doc.moveDown(0.5);

      // Grand total
      doc
        .moveTo(50, y + 5)
        .lineTo(doc.page.width - 50, y + 5)
        .strokeColor('#1B4F8A')
        .stroke();

      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .text(
          `Grand Total:    NGN ${Number(data.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          50, y + 12,
          { align: 'right' }
        );

      doc.moveDown(3);

      // Payment info
      doc.fontSize(10).font('Helvetica');
      doc.text(`Payment Method: ${data.paymentMethod}`);
      doc.text(`Dispensed By:   ${data.dispensedBy?.fullName || 'N/A'}`);
      doc.moveDown(2);

      // Footer
      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#5F7A96')
        .text('Thank you — Keep medications out of reach of children.', { align: 'center' })
        .text(`Generated on ${new Date().toLocaleString('en-GB')}`, { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generate a full inventory report PDF
 *
 * @param {Array} drugs - Array of drug documents with populated category/supplier
 * @param {Object} summary - Summary metrics { totalValue, totalDrugs, lowStockCount, expiredCount }
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generateInventoryReport = async (drugs, summary) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      addPharmacyHeader(doc);

      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('FULL INVENTORY REPORT', { align: 'center' })
        .moveDown(0.5);

      doc.fontSize(10).font('Helvetica');
      doc.text(`Generated: ${new Date().toLocaleString('en-GB')}`, { align: 'right' });
      doc.text(`Total Drugs: ${summary.totalDrugs} | Total Value: NGN ${Number(summary.totalValue).toLocaleString('en-US', { minimumFractionBits: 2 })}`);
      doc.text(`Low Stock: ${summary.lowStockCount} | Expired: ${summary.expiredCount}`);
      doc.moveDown(1);

      const columns = ['Drug Code', 'Name', 'Category', 'Qty', 'Min Level', 'Expiry', 'Unit Price', 'Stock Value'];
      const widths = [70, 130, 80, 40, 50, 70, 70, 70];

      let y = addTableHeader(doc, columns, widths, doc.y);

      drugs.forEach((drug, i) => {
        if (y > 700) {
          doc.addPage();
          y = 50;
          y = addTableHeader(doc, columns, widths, y);
        }

        const row = [
          drug.drugCode,
          drug.name,
          drug.category?.name || 'N/A',
          String(drug.quantityInStock),
          String(drug.minimumStockLevel),
          drug.expiryDate ? new Date(drug.expiryDate).toLocaleDateString('en-GB') : 'N/A',
          `NGN ${Number(drug.unitPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          `NGN ${Number(drug.quantityInStock * drug.unitPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        ];

        y = addTableRow(doc, row, widths, y, { alternate: i % 2 === 1 });
      });

      doc.moveDown(2);
      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(`Total Inventory Value: NGN ${Number(summary.totalValue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, { align: 'right' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generate a dispensing report PDF within a date range
 *
 * @param {Array} records - Array of dispensing records
 * @param {Object} range - { startDate, endDate }
 * @param {Object} totals - { totalRevenue, totalTransactions }
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generateDispensingReport = async (records, range, totals) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      addPharmacyHeader(doc);

      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('DISPENSING REPORT', { align: 'center' })
        .moveDown(0.5);

      doc.fontSize(10).font('Helvetica');
      doc.text(`Period: ${new Date(range.startDate).toLocaleDateString('en-GB')} — ${new Date(range.endDate).toLocaleDateString('en-GB')}`, { align: 'center' });
      doc.text(`Total Transactions: ${totals.totalTransactions} | Total Revenue: NGN ${Number(totals.totalRevenue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`);
      doc.moveDown(1);

      const columns = ['Disp. Code', 'Patient', 'Items', 'Amount', 'Payment', 'Date'];
      const widths = [100, 150, 50, 100, 80, 80];

      let y = addTableHeader(doc, columns, widths, doc.y);

      records.forEach((rec, i) => {
        if (y > 700) {
          doc.addPage();
          y = 50;
          y = addTableHeader(doc, columns, widths, y);
        }

        const row = [
          rec.dispensingCode,
          rec.patientName,
          String(rec.items?.length || 0),
          `NGN ${Number(rec.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          rec.paymentMethod,
          new Date(rec.date).toLocaleDateString('en-GB'),
        ];

        y = addTableRow(doc, row, widths, y, { alternate: i % 2 === 1 });
      });

      doc.moveDown(2);
      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(`Total Revenue: NGN ${Number(totals.totalRevenue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, { align: 'right' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generate a stock movement report PDF
 *
 * @param {Array} movements - Array of stock movement records with populated drug/user
 * @param {Object} range - { startDate, endDate }
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generateStockMovementReport = async (movements, range) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      addPharmacyHeader(doc);

      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('STOCK MOVEMENT REPORT', { align: 'center' })
        .moveDown(0.5);

      doc.fontSize(10).font('Helvetica');
      doc.text(`Period: ${new Date(range.startDate).toLocaleDateString('en-GB')} — ${new Date(range.endDate).toLocaleDateString('en-GB')}`, { align: 'center' });
      doc.moveDown(1);

      const columns = ['Drug', 'Type', 'Qty', 'Previous', 'New', 'Reason', 'Date'];
      const widths = [110, 80, 50, 60, 60, 120, 80];

      let y = addTableHeader(doc, columns, widths, doc.y);

      movements.forEach((mov, i) => {
        if (y > 700) {
          doc.addPage();
          y = 50;
          y = addTableHeader(doc, columns, widths, y);
        }

        const row = [
          mov.drug?.name || 'Unknown',
          mov.movementType,
          String(mov.quantity),
          String(mov.previousStock ?? '—'),
          String(mov.newStock ?? '—'),
          mov.reason || '—',
          new Date(mov.date).toLocaleDateString('en-GB'),
        ];

        y = addTableRow(doc, row, widths, y, { alternate: i % 2 === 1 });
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generate an expiry report PDF
 *
 * @param {Array} expired - Already expired drugs
 * @param {Array} expiringSoon - Drugs expiring within 30 days
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generateExpiryReport = async (expired, expiringSoon) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      addPharmacyHeader(doc);

      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('EXPIRY STATUS REPORT', { align: 'center' })
        .moveDown(1);

      // Expired section
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#DC3545')
        .text(`EXPIRED DRUGS (${expired.length})`)
        .fillColor('#000')
        .font('Helvetica')
        .fontSize(9)
        .moveDown(0.3);

      const columns = ['Drug', 'Batch', 'Qty', 'Expiry Date', 'Supplier'];
      const widths = [170, 120, 50, 100, 130];

      let y = addTableHeader(doc, columns, widths, doc.y);

      expired.forEach((drug, i) => {
        if (y > 700) {
          doc.addPage();
          y = 50;
        }
        const row = [
          drug.name,
          drug.batchNumber || '—',
          String(drug.quantityInStock),
          new Date(drug.expiryDate).toLocaleDateString('en-GB'),
          drug.supplier?.name || '—',
        ];
        y = addTableRow(doc, row, widths, y, { alternate: i % 2 === 1 });
      });

      doc.moveDown(1.5);

      // Expiring Soon section
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#F4A800')
        .text(`EXPIRING SOON (WITHIN 30 DAYS) (${expiringSoon.length})`)
        .fillColor('#000')
        .font('Helvetica')
        .fontSize(9)
        .moveDown(0.3);

      y = addTableHeader(doc, columns, widths, doc.y);

      expiringSoon.forEach((drug, i) => {
        if (y > 700) {
          doc.addPage();
          y = 50;
          y = addTableHeader(doc, columns, widths, y);
        }
        const row = [
          drug.name,
          drug.batchNumber || '—',
          String(drug.quantityInStock),
          new Date(drug.expiryDate).toLocaleDateString('en-GB'),
          drug.supplier?.name || '—',
        ];
        y = addTableRow(doc, row, widths, y, { alternate: i % 2 === 1 });
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generate a low stock report PDF
 *
 * @param {Array} drugs - Drugs below minimum stock level (populated with supplier)
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generateLowStockReport = async (drugs) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      addPharmacyHeader(doc);

      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('LOW STOCK ALERT REPORT', { align: 'center' })
        .moveDown(0.5);

      doc
        .fontSize(10)
        .font('Helvetica')
        .text(`Total low-stock items: ${drugs.length}`, { align: 'center' })
        .moveDown(1);

      const columns = ['Drug', 'Category', 'Current Qty', 'Min Level', 'Shortage', 'Supplier'];
      const widths = [120, 90, 70, 60, 60, 150];

      let y = addTableHeader(doc, columns, widths, doc.y);

      drugs.forEach((drug, i) => {
        if (y > 700) {
          doc.addPage();
          y = 50;
          y = addTableHeader(doc, columns, widths, y);
        }

        const shortage = drug.minimumStockLevel - drug.quantityInStock;
        const row = [
          drug.name,
          drug.category?.name || '—',
          String(drug.quantityInStock),
          String(drug.minimumStockLevel),
          String(Math.max(0, shortage)),
          drug.supplier?.name || '—',
        ];

        y = addTableRow(doc, row, widths, y, { alternate: i % 2 === 1 });
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
