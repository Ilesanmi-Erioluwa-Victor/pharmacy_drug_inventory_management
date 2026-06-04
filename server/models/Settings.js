import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    pharmacyName: { type: String, default: 'City Pharmacy' },
    pharmacyAddress: { type: String, default: '123 Health Street, Lagos, Nigeria' },
    pharmacyPhone: { type: String, default: '+234 800 000 0000' },
    lowStockDefault: { type: Number, default: 10 },
    expiryAlertWindow: { type: Number, default: 30 },
    emailAlertsEnabled: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('Settings', settingsSchema);
