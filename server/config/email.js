import nodemailer from 'nodemailer';

export const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

export const sendMail = async ({ to, subject, html }) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[email skipped] ${subject}`);
    return;
  }
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    html
  });
};

/**
 * Send low stock alert email
 */
export const sendLowStockAlert = async (to, { drugName, drugCode, currentStock, minimumLevel, supplier }) => {
  const supplierInfo = supplier
    ? `<p>Supplier: ${supplier.name} ${supplier.phone ? `— ${supplier.phone}` : ''}</p>`
    : '';

  await sendMail({
    to,
    subject: `⚠️ LOW STOCK ALERT: ${drugName} (${drugCode})`,
    html: `
      <h2 style="color:#F4A800;">Low Stock Warning</h2>
      <p><strong>Drug:</strong> ${drugName} (${drugCode})</p>
      <p><strong>Current Stock:</strong> ${currentStock}</p>
      <p><strong>Minimum Required:</strong> ${minimumLevel}</p>
      ${supplierInfo}
      <p style="margin-top:20px;">
        <a href="${process.env.CLIENT_URL}/alerts/low-stock"
           style="background:#1B4F8A;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;">
          Restock Now
        </a>
      </p>
    `,
  });
};

/**
 * Send out of stock critical alert email
 */
export const sendOutOfStockAlert = async (to, { drugName, drugCode, minimumLevel }) => {
  await sendMail({
    to,
    subject: `🚨 OUT OF STOCK: ${drugName} (${drugCode})`,
    html: `
      <h2 style="color:#DC3545;">Critical: Out of Stock</h2>
      <p><strong>Drug:</strong> ${drugName} (${drugCode})</p>
      <p><strong>Stock Level:</strong> 0 units</p>
      <p><strong>Minimum Required:</strong> ${minimumLevel}</p>
      <p>This drug is completely out of stock and cannot be dispensed until restocked.</p>
      <p style="margin-top:20px;">
        <a href="${process.env.CLIENT_URL}/stock/in"
           style="background:#DC3545;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;">
          Record Stock Arrival
        </a>
      </p>
    `,
  });
};

/**
 * Send expiry warning email (used by daily cron job)
 */
export const sendExpiryWarning = async (to, { expiringSoon, expired }) => {
  let expiringRows = '';
  expiringSoon.forEach((d) => {
    expiringRows += `<tr><td>${d.name}</td><td>${d.batchNumber || '—'}</td><td>${d.quantityInStock}</td><td>${new Date(d.expiryDate).toLocaleDateString('en-GB')}</td></tr>`;
  });

  let expiredRows = '';
  expired.forEach((d) => {
    expiredRows += `<tr><td>${d.name}</td><td>${d.batchNumber || '—'}</td><td>${d.quantityInStock}</td><td>${new Date(d.expiryDate).toLocaleDateString('en-GB')}</td></tr>`;
  });

  await sendMail({
    to,
    subject: `📋 Daily Expiry Summary — ${new Date().toLocaleDateString('en-GB')}`,
    html: `
      <h2>Daily Expiry Status Report</h2>
      ${expired.length ? `<h3 style="color:#DC3545;">Expired Drugs (${expired.length})</h3>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;">
        <tr style="background:#DC3545;color:white;"><th>Drug</th><th>Batch</th><th>Qty</th><th>Expiry</th></tr>
        ${expiredRows}
      </table>` : '<p>No expired drugs.</p>'}

      ${expiringSoon.length ? `<h3 style="color:#F4A800;margin-top:20px;">Expiring Within 30 Days (${expiringSoon.length})</h3>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;">
        <tr style="background:#F4A800;color:white;"><th>Drug</th><th>Batch</th><th>Qty</th><th>Expiry</th></tr>
        ${expiringRows}
      </table>` : '<p>No drugs expiring within 30 days.</p>'}
      <p style="margin-top:20px;"><a href="${process.env.CLIENT_URL}/alerts/expiry">View Full Report</a></p>
    `,
  });
};

/**
 * Send password reset email with reset link
 */
export const sendPasswordResetEmail = async (to, resetToken) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  await sendMail({
    to,
    subject: 'Password Reset — Pharmacy Inventory System',
    html: `
      <h2>Password Reset Request</h2>
      <p>You requested a password reset. Click the link below to set a new password. This link expires in 1 hour.</p>
      <p style="margin:20px 0;">
        <a href="${resetUrl}"
           style="background:#1B4F8A;color:white;padding:12px 24px;text-decoration:none;border-radius:5px;font-size:16px;">
          Reset Password
        </a>
      </p>
      <p>If you did not request this, please ignore this email.</p>
      <p><small>Link: ${resetUrl}</small></p>
    `,
  });
};

/**
 * Send welcome email to newly created staff account
 */
export const sendWelcomeEmail = async (to, { fullName, tempPassword, role }) => {
  const loginUrl = `${process.env.CLIENT_URL}/login`;

  await sendMail({
    to,
    subject: `Welcome to ${process.env.PHARMACY_NAME || 'Pharmacy'} Inventory System`,
    html: `
      <h2>Welcome, ${fullName}!</h2>
      <p>Your account has been created with the following credentials:</p>
      <p><strong>Email:</strong> ${to}</p>
      <p><strong>Temporary Password:</strong> ${tempPassword}</p>
      <p><strong>Role:</strong> ${role}</p>
      <p style="margin:20px 0;">
        <a href="${loginUrl}"
           style="background:#0F9D58;color:white;padding:12px 24px;text-decoration:none;border-radius:5px;font-size:16px;">
          Login to System
        </a>
      </p>
      <p>Please change your password on first login.</p>
    `,
  });
};

