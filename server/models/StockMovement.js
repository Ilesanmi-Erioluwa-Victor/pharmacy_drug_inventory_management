import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema({
  drug: { type: mongoose.Schema.Types.ObjectId, ref: 'Drug', required: true },
  movementType: { type: String, enum: ['Stock In', 'Stock Out', 'Adjustment', 'Return', 'Damage Write-Off'], required: true },
  quantity: { type: Number, required: true },
  previousStock: Number,
  newStock: Number,
  reason: String,
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  invoiceNumber: String,
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  date: { type: Date, default: Date.now },
  notes: String
});

export default mongoose.model('StockMovement', stockMovementSchema);

