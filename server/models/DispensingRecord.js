import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    drug: { type: mongoose.Schema.Types.ObjectId, ref: 'Drug' },
    drugName: String,
    quantity: Number,
    unitPrice: Number,
    totalPrice: Number,
    expiryDate: Date,
    batchNumber: String
  },
  { _id: false }
);

const dispensingRecordSchema = new mongoose.Schema({
  dispensingCode: { type: String, unique: true, index: true },
  patientName: { type: String, required: true },
  patientID: String,
  patientPhone: String,
  prescribedBy: String,
  dispensedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [itemSchema],
  totalAmount: Number,
  paymentMethod: { type: String, enum: ['Cash', 'Card', 'Insurance', 'NHIS', 'Free'], default: 'Cash' },
  notes: String,
  date: { type: Date, default: Date.now }
});

export default mongoose.model('DispensingRecord', dispensingRecordSchema);

