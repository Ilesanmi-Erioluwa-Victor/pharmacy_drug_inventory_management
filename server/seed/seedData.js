import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: resolve(__dirname, '../.env') });

import User from '../models/User.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import Drug from '../models/Drug.js';
import StockMovement from '../models/StockMovement.js';
import DispensingRecord from '../models/DispensingRecord.js';
import AuditLog from '../models/AuditLog.js';

dotenv.config();

// ─── Seed Data ───────────────────────────────────────────────────────────────

const users = [
  {
    fullName: 'Admin User',
    email: 'admin@pharmacy.com',
    password: 'Admin@1234',
    role: 'admin',
    phone: '+234 800 000 0001',
  },
  {
    fullName: 'Pharmacist User',
    email: 'pharmacist@pharmacy.com',
    password: 'Pharma@1234',
    role: 'pharmacist',
    phone: '+234 800 000 0002',
  },
  {
    fullName: 'Manager User',
    email: 'manager@pharmacy.com',
    password: 'Manager@1234',
    role: 'manager',
    phone: '+234 800 000 0003',
  },
];

const categories = [
  { name: 'Antibiotics', description: 'Drugs used to treat bacterial infections' },
  { name: 'Analgesics', description: 'Pain relief medications' },
  { name: 'Vitamins', description: 'Dietary supplements and multivitamins' },
  { name: 'Antifungals', description: 'Medications for fungal infections' },
  { name: 'Antihypertensives', description: 'Blood pressure management drugs' },
];

const suppliers = [
  {
    name: 'HealthPlus Pharmaceuticals Ltd.',
    contactPerson: 'Mr. Chidi Okonkwo',
    phone: '+234 801 234 5678',
    email: 'chidi.okonkwo@healthplus.com',
    address: '42 Industrial Avenue, Ikeja, Lagos',
    notes: 'Primary supplier for antibiotics and analgesics',
  },
  {
    name: 'MediCare Distributors',
    contactPerson: 'Mrs. Funmi Adebayo',
    phone: '+234 802 345 6789',
    email: 'funmi@medicare-dist.com',
    address: '15 Mercy Road, Ibadan, Oyo State',
    notes: 'Supplies vitamins and antihypertensives',
  },
];

const getSampleDrugs = (categoryIds, supplierIds) => {
  const now = new Date();
  const daysFromNow = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  return [
    {
      drugCode: 'DRG-0001',
      name: 'Amoxicillin',
      genericName: 'Amoxicillin Trihydrate',
      brand: 'Amoxil',
      category: categoryIds.Antibiotics,
      supplier: supplierIds[0],
      dosageForm: 'Capsule',
      strength: '500mg',
      unit: 'Capsules',
      unitPrice: 150,
      sellingPrice: 250,
      quantityInStock: 500,
      minimumStockLevel: 100,
      expiryDate: daysFromNow(365),
      manufacturingDate: daysFromNow(-60),
      batchNumber: 'AMX-2025-001',
      storageCondition: 'Room Temperature',
      description: 'Broad-spectrum antibiotic for bacterial infections',
    },
    {
      drugCode: 'DRG-0002',
      name: 'Paracetamol',
      genericName: 'Acetaminophen',
      brand: 'Panadol',
      category: categoryIds.Analgesics,
      supplier: supplierIds[0],
      dosageForm: 'Tablet',
      strength: '500mg',
      unit: 'Tablets',
      unitPrice: 30,
      sellingPrice: 80,
      quantityInStock: 8,    // ← LOW STOCK (minimumStockLevel = 50)
      minimumStockLevel: 50,
      expiryDate: daysFromNow(400),
      manufacturingDate: daysFromNow(-30),
      batchNumber: 'PAR-2025-002',
      storageCondition: 'Room Temperature',
      description: 'Fever reducer and mild pain reliever',
    },
    {
      drugCode: 'DRG-0003',
      name: 'Ibuprofen',
      genericName: 'Ibuprofen',
      brand: 'Brufen',
      category: categoryIds.Analgesics,
      supplier: supplierIds[0],
      dosageForm: 'Tablet',
      strength: '400mg',
      unit: 'Tablets',
      unitPrice: 45,
      sellingPrice: 120,
      quantityInStock: 0,    // ← OUT OF STOCK
      minimumStockLevel: 30,
      expiryDate: daysFromNow(300),
      manufacturingDate: daysFromNow(-90),
      batchNumber: 'IBU-2025-003',
      storageCondition: 'Room Temperature',
      description: 'Anti-inflammatory pain reliever',
    },
    {
      drugCode: 'DRG-0004',
      name: 'Vitamin C',
      genericName: 'Ascorbic Acid',
      brand: 'C-Vit',
      category: categoryIds.Vitamins,
      supplier: supplierIds[1],
      dosageForm: 'Tablet',
      strength: '1000mg',
      unit: 'Tablets',
      unitPrice: 20,
      sellingPrice: 60,
      quantityInStock: 200,
      minimumStockLevel: 50,
      expiryDate: daysFromNow(-10), // ← EXPIRED
      manufacturingDate: daysFromNow(-365),
      batchNumber: 'VTC-2024-001',
      storageCondition: 'Room Temperature',
      description: 'Immune system support supplement',
    },
    {
      drugCode: 'DRG-0005',
      name: 'Amoxicillin Suspension',
      genericName: 'Amoxicillin Trihydrate',
      brand: 'Amoxil',
      category: categoryIds.Antibiotics,
      supplier: supplierIds[0],
      dosageForm: 'Syrup',
      strength: '250mg/5ml',
      unit: 'Bottles',
      unitPrice: 350,
      sellingPrice: 600,
      quantityInStock: 30,
      minimumStockLevel: 10,
      expiryDate: daysFromNow(20), // ← EXPIRING SOON
      manufacturingDate: daysFromNow(-180),
      batchNumber: 'AMX-SYP-2025-001',
      storageCondition: 'Room Temperature',
      description: 'Liquid antibiotic for paediatric use',
    },
    {
      drugCode: 'DRG-0006',
      name: 'Metronidazole',
      genericName: 'Metronidazole',
      brand: 'Flagyl',
      category: categoryIds.Antibiotics,
      supplier: supplierIds[0],
      dosageForm: 'Tablet',
      strength: '400mg',
      unit: 'Tablets',
      unitPrice: 40,
      sellingPrice: 100,
      quantityInStock: 150,
      minimumStockLevel: 40,
      expiryDate: daysFromNow(500),
      manufacturingDate: daysFromNow(-120),
      batchNumber: 'MET-2025-004',
      storageCondition: 'Room Temperature',
      description: 'Anti-protozoal and antibacterial agent',
    },
    {
      drugCode: 'DRG-0007',
      name: 'Clotrimazole Cream',
      genericName: 'Clotrimazole',
      brand: 'Canesten',
      category: categoryIds.Antifungals,
      supplier: supplierIds[1],
      dosageForm: 'Cream',
      strength: '1% w/w',
      unit: 'Tubes',
      unitPrice: 200,
      sellingPrice: 450,
      quantityInStock: 60,
      minimumStockLevel: 15,
      expiryDate: daysFromNow(250),
      manufacturingDate: daysFromNow(-60),
      batchNumber: 'CLT-2025-001',
      storageCondition: 'Cool & Dry',
      description: 'Topical antifungal cream for skin infections',
    },
    {
      drugCode: 'DRG-0008',
      name: 'Lisinopril',
      genericName: 'Lisinopril',
      brand: 'Zestril',
      category: categoryIds.Antihypertensives,
      supplier: supplierIds[1],
      dosageForm: 'Tablet',
      strength: '10mg',
      unit: 'Tablets',
      unitPrice: 80,
      sellingPrice: 200,
      quantityInStock: 500,
      minimumStockLevel: 50,
      expiryDate: daysFromNow(600),
      manufacturingDate: daysFromNow(-45),
      batchNumber: 'LIS-2025-001',
      storageCondition: 'Room Temperature',
      description: 'ACE inhibitor for hypertension management',
    },
    {
      drugCode: 'DRG-0009',
      name: 'Multivitamin',
      genericName: 'Multivitamin Mineral Complex',
      brand: 'Supradyn',
      category: categoryIds.Vitamins,
      supplier: supplierIds[1],
      dosageForm: 'Tablet',
      strength: '1 tablet',
      unit: 'Tablets',
      unitPrice: 25,
      sellingPrice: 70,
      quantityInStock: 350,
      minimumStockLevel: 80,
      expiryDate: daysFromNow(450),
      manufacturingDate: daysFromNow(-30),
      batchNumber: 'MVT-2025-001',
      storageCondition: 'Cool & Dry',
      description: 'Daily multivitamin with essential minerals',
    },
    {
      drugCode: 'DRG-0010',
      name: 'Nystatin Drops',
      genericName: 'Nystatin',
      brand: 'Mycostatin',
      category: categoryIds.Antifungals,
      supplier: supplierIds[1],
      dosageForm: 'Drops',
      strength: '100,000 IU/ml',
      unit: 'Bottles',
      unitPrice: 180,
      sellingPrice: 400,
      quantityInStock: 25,
      minimumStockLevel: 5,  // ← adequate stock
      expiryDate: daysFromNow(180),
      manufacturingDate: daysFromNow(-60),
      batchNumber: 'NYS-2025-001',
      storageCondition: 'Refrigerated',
      description: 'Oral antifungal suspension for oral thrush',
    },
  ];
};

const getStockMovements = (drugIds, userIds, supplierIds) => [
  {
    drug: drugIds[0],  // Amoxicillin
    movementType: 'Stock In',
    quantity: 500,
    previousStock: 0,
    newStock: 500,
    reason: 'Initial stock',
    supplier: supplierIds[0],
    performedBy: userIds[0], // Admin
  },
  {
    drug: drugIds[4],  // Amoxicillin Suspension
    movementType: 'Stock In',
    quantity: 30,
    previousStock: 0,
    newStock: 30,
    reason: 'Initial stock',
    supplier: supplierIds[0],
    performedBy: userIds[0],
  },
  {
    drug: drugIds[2],  // Ibuprofen
    movementType: 'Stock Out',
    quantity: -500,
    previousStock: 500,
    newStock: 0,
    reason: 'High demand — all units dispensed',
    performedBy: userIds[1], // Pharmacist
  },
  {
    drug: drugIds[0],  // Amoxicillin
    movementType: 'Stock Out',
    quantity: -100,
    previousStock: 500,
    newStock: 400,
    reason: 'Dispensed to patient',
    performedBy: userIds[1],
  },
  {
    drug: drugIds[7],  // Lisinopril
    movementType: 'Stock In',
    quantity: 500,
    previousStock: 0,
    newStock: 500,
    reason: 'Initial stock',
    supplier: supplierIds[1],
    performedBy: userIds[0],
  },
];

const getDispensingRecords = (drugIds, userIds) => [
  {
    dispensingCode: 'DISP-20250001',
    patientName: 'Grace Okonkwo',
    patientID: 'PAT-001',
    patientPhone: '+234 803 111 2222',
    prescribedBy: 'Dr. Adeleke',
    dispensedBy: userIds[1],
    items: [
      { drug: drugIds[0], drugName: 'Amoxicillin', quantity: 60, unitPrice: 250, totalPrice: 15000, batchNumber: 'AMX-2025-001' },
      { drug: drugIds[1], drugName: 'Paracetamol', quantity: 30, unitPrice: 80, totalPrice: 2400, batchNumber: 'PAR-2025-002' },
    ],
    totalAmount: 17400,
    paymentMethod: 'Cash',
    notes: 'Prescribed for bacterial throat infection with fever',
  },
  {
    dispensingCode: 'DISP-20250002',
    patientName: 'Musa Bello',
    patientID: 'PAT-002',
    patientPhone: '+234 803 333 4444',
    prescribedBy: 'Dr. Ngozi',
    dispensedBy: userIds[1],
    items: [
      { drug: drugIds[5], drugName: 'Metronidazole', quantity: 30, unitPrice: 100, totalPrice: 3000, batchNumber: 'MET-2025-004' },
    ],
    totalAmount: 3000,
    paymentMethod: 'NHIS',
    notes: 'Treatment for gastrointestinal infection',
  },
  {
    dispensingCode: 'DISP-20250003',
    patientName: 'Sarah Adeyemi',
    patientID: 'PAT-003',
    patientPhone: '+234 803 555 6666',
    prescribedBy: 'Dr. Adeleke',
    dispensedBy: userIds[1],
    items: [
      { drug: drugIds[7], drugName: 'Lisinopril', quantity: 90, unitPrice: 200, totalPrice: 18000, batchNumber: 'LIS-2025-001' },
    ],
    totalAmount: 18000,
    paymentMethod: 'Insurance',
    notes: '3-month supply for hypertension management',
  },
];

// ─── Seeder Logic ────────────────────────────────────────────────────────────

const seed = async () => {
  try {
    console.log('\n  🌱 Pharmacy Inventory System — Seeding Database...\n');

    await mongoose.connect(process.env.MONGO_URI);
    console.log('  ✅ Connected to MongoDB');

    // Clear existing data (order matters for referential integrity)
    console.log('  🗑️  Clearing existing data...');
    await DispensingRecord.deleteMany({});
    await StockMovement.deleteMany({});
    await Drug.deleteMany({});
    await Supplier.deleteMany({});
    await Category.deleteMany({});
    await User.deleteMany({});
    await AuditLog.deleteMany({});

    // ── Users ──────────────────────────────────────────────────────────────

    console.log('  👤 Creating users...');
    const createdUsers = await User.create(users);
    const adminUser = createdUsers.find((u) => u.role === 'admin');
    const pharmacistUser = createdUsers.find((u) => u.role === 'pharmacist');
    const managerUser = createdUsers.find((u) => u.role === 'manager');
    const userIds = [adminUser._id, pharmacistUser._id, managerUser._id];

    console.log(`     Admin:       admin@pharmacy.com / Admin@1234`);
    console.log(`     Pharmacist:  pharmacist@pharmacy.com / Pharma@1234`);
    console.log(`     Manager:     manager@pharmacy.com / Manager@1234`);

    // ── Categories ─────────────────────────────────────────────────────────

    console.log('  📂 Creating categories...');
    const createdCategories = await Category.create(
      categories.map((c) => ({ ...c, createdBy: adminUser._id }))
    );
    const categoryIds = {};
    createdCategories.forEach((cat) => {
      categoryIds[cat.name] = cat._id;
    });
    console.log(`     ${createdCategories.map((c) => c.name).join(', ')}`);

    // ── Suppliers ──────────────────────────────────────────────────────────

    console.log('  🏭 Creating suppliers...');
    const createdSuppliers = await Supplier.create(
      suppliers.map((s) => ({ ...s, createdBy: adminUser._id }))
    );
    const supplierIds = createdSuppliers.map((s) => s._id);
    console.log(`     ${createdSuppliers.map((s) => s.name).join(', ')}`);

    // ── Drugs ──────────────────────────────────────────────────────────────

    console.log('  💊 Creating drugs...');
    const drugData = getSampleDrugs(categoryIds, supplierIds);
    const createdDrugs = await Drug.create(
      drugData.map((d) => ({ ...d, addedBy: adminUser._id }))
    );
    const drugIds = createdDrugs.map((d) => d._id);

    console.log(`     ${createdDrugs.length} drugs created`);
    createdDrugs.forEach((d) => {
      const now = new Date();
      const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      let tag = '  ✅';
      if (d.expiryDate < now) tag = '  ❌ EXPIRED';
      else if (d.quantityInStock === 0) tag = '  🔴 OUT OF STOCK';
      else if (d.quantityInStock <= d.minimumStockLevel) tag = '  🟡 LOW STOCK';
      else if (d.expiryDate <= in30Days) tag = '  🟠 EXPIRING SOON';
      console.log(`     ${tag}  ${d.drugCode} — ${d.name} (Stock: ${d.quantityInStock})`);
    });

    // ── Stock Movements ────────────────────────────────────────────────────

    console.log('  📦 Creating stock movements...');
    const movements = getStockMovements(drugIds, [adminUser._id, pharmacistUser._id], supplierIds);
    await StockMovement.create(movements);
    console.log(`     ${movements.length} stock movements recorded`);

    // ── Dispensing Records ─────────────────────────────────────────────────

    console.log('  🧾 Creating dispensing records...');
    const dispensingData = getDispensingRecords(drugIds, [adminUser._id, pharmacistUser._id]);
    const createdDispensings = await DispensingRecord.create(dispensingData);
    console.log(`     ${createdDispensings.length} dispensing records created`);
    createdDispensings.forEach((d) => {
      console.log(`     ${d.dispensingCode} — ${d.patientName} (NGN ${d.totalAmount.toLocaleString()})`);
    });

    // ── Summary ────────────────────────────────────────────────────────────

    console.log('\n  ───────────────────────────────────────');
    console.log('  ✅ Database seeding completed successfully!\n');
    console.log('  📋  Summary:');
    console.log(`     Users:              ${createdUsers.length}`);
    console.log(`     Categories:         ${createdCategories.length}`);
    console.log(`     Suppliers:          ${createdSuppliers.length}`);
    console.log(`     Drugs:              ${createdDrugs.length}`);
    console.log(`     Stock Movements:    ${movements.length}`);
    console.log(`     Dispensing Records: ${createdDispensings.length}`);
    console.log('\n  🔑  Login Credentials:');
    console.log('     Admin:       admin@pharmacy.com / Admin@1234');
    console.log('     Pharmacist:  pharmacist@pharmacy.com / Pharma@1234');
    console.log('     Manager:     manager@pharmacy.com / Manager@1234\n');

    process.exit(0);
  } catch (error) {
    console.error('\n  ❌ Seeding failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

seed();
