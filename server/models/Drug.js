import mongoose from 'mongoose';

const drugSchema = new mongoose.Schema(
  {
    drugCode: { type: String, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    genericName: String,
    brand: String,
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    dosageForm: {
      type: String,
      enum: ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Drops', 'Inhaler', 'Suppository', 'Patch', 'Other'],
      default: 'Tablet'
    },
    strength: String,
    unit: String,
    unitPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    quantityInStock: { type: Number, required: true, default: 0, min: 0 },
    minimumStockLevel: { type: Number, required: true, default: 10, min: 0 },
    expiryDate: { type: Date, required: true },
    manufacturingDate: Date,
    batchNumber: String,
    storageCondition: { type: String, enum: ['Room Temperature', 'Refrigerated', 'Frozen', 'Cool & Dry'], default: 'Room Temperature' },
    description: String,
    image: String,
    isActive: { type: Boolean, default: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

drugSchema.index({ name: 1, dosageForm: 1, strength: 1, batchNumber: 1 }, { unique: true });

export default mongoose.model('Drug', drugSchema);

