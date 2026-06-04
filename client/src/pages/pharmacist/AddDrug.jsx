import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';

/**
 * AddDrug — Register a new pharmaceutical product
 * ──────────────────────────────────────────────────────────────────────────────
 * Defence note for students:
 *   This form demonstrates several important pharmacy-system concepts:
 *
 *   1. Auto-generated DrugCode (DRG-NNNN) — handled server-side so the
 *      pharmacist never has to remember the last sequence number.
 *
 *   2. Dropdown options for dosage forms and storage conditions are
 *      defined as constants to enforce data integrity. Free-text entry
 *      for these fields would lead to inconsistencies (e.g. "Tablet"
 *      vs "tablet" vs "TAB").
 *
 *   3. Client-side validation prevents incomplete submissions from
 *      hitting the server, reducing unnecessary network traffic and
 *      giving the user immediate feedback.
 *
 *   4. The form fetches categories and suppliers from the database on
 *      mount so the dropdowns always reflect current data.
 *
 * API contract:
 *   POST /drugs
 *   Body: { name, genericName, brand, category, supplier, dosageForm,
 *           strength, unit, unitPrice, sellingPrice, quantityInStock,
 *           minimumStockLevel, expiryDate, manufacturingDate,
 *           batchNumber, storageCondition, description }
 *   → { success: true, drug: { ... } }
 */

// ─── Dropdown option sets ────────────────────────────────────────────────────
// PRD Drug.dosageForm enum values — kept lowercase to match backend
const DOSAGE_FORMS = [
  { value: 'Tablet',      label: 'Tablet' },
  { value: 'Capsule',     label: 'Capsule' },
  { value: 'Syrup',       label: 'Syrup' },
  { value: 'Injection',   label: 'Injection' },
  { value: 'Cream',       label: 'Cream' },
  { value: 'Drops',       label: 'Drops' },
  { value: 'Inhaler',     label: 'Inhaler' },
  { value: 'Suppository', label: 'Suppository' },
  { value: 'Patch',       label: 'Patch' },
  { value: 'Other',       label: 'Other' },
];

const UNITS = [
  { value: 'Tablets',   label: 'Tablets' },
  { value: 'Bottles',   label: 'Bottles' },
  { value: 'Vials',     label: 'Vials' },
  { value: 'Sachets',   label: 'Sachets' },
  { value: 'Capsules',  label: 'Capsules' },
  { value: 'Tubes',     label: 'Tubes' },
  { value: 'Ampoules',  label: 'Ampoules' },
  { value: 'Pieces',    label: 'Pieces' },
];

// PRD Drug.storageCondition enum values
const STORAGE_CONDITIONS = [
  { value: 'Room Temperature', label: 'Room Temperature' },
  { value: 'Refrigerated',     label: 'Refrigerated (2–8 °C)' },
  { value: 'Frozen',           label: 'Frozen (−20 °C)' },
  { value: 'Cool & Dry',       label: 'Cool & Dry' },
];

// ─── Form field definitions ──────────────────────────────────────────────────

/** Initial empty form state — every field starts as an empty string */
const INITIAL_FORM = {
  name: '',
  genericName: '',
  brand: '',
  category: '',
  supplier: '',
  dosageForm: 'Tablet',
  strength: '',
  unit: 'Tablets',
  unitPrice: '',
  sellingPrice: '',
  quantityInStock: '',
  minimumStockLevel: '',
  expiryDate: '',
  manufacturingDate: '',
  batchNumber: '',
  storageCondition: 'Room Temperature',
  description: '',
};

export default function AddDrug() {
  const navigate = useNavigate();

  // ─── State ─────────────────────────────────────────────────────────────
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // ─── Fetch dropdown data on mount ──────────────────────────────────────
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [catRes, supRes] = await Promise.all([
          api.get('/categories'),
          api.get('/suppliers'),
        ]);
        setCategories(catRes.data.categories || []);
        setSuppliers(supRes.data.suppliers || []);
      } catch {
        // Non-fatal — dropdowns stay empty, user can still fill other fields
      }
    };
    loadDropdowns();
  }, []);

  // ─── Input change handler ──────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change so the red border disappears immediately
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // ─── Client-side validation ────────────────────────────────────────────
  /**
   * Defence note: Validation mirrors the backend Mongoose required fields.
   * We validate here first to give the pharmacist instant feedback before
   * the request ever leaves the browser.
   */
  const validate = () => {
    const errs = {};

    if (!form.name.trim()) errs.name = 'Drug name is required';
    if (!form.category)     errs.category = 'Category is required';
    if (!form.expiryDate)   errs.expiryDate = 'Expiry date is required';

    if (!form.unitPrice || Number(form.unitPrice) < 0)
      errs.unitPrice = 'Valid unit price is required';

    if (!form.sellingPrice || Number(form.sellingPrice) < 0)
      errs.sellingPrice = 'Valid selling price is required';

    if (form.unitPrice && form.sellingPrice && Number(form.sellingPrice) < Number(form.unitPrice))
      errs.sellingPrice = 'Selling price should be ≥ purchase price';

    if (form.quantityInStock && Number(form.quantityInStock) < 0)
      errs.quantityInStock = 'Quantity cannot be negative';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ─── Form submission ───────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setLoading(true);
    try {
      // Build payload — convert numeric strings to actual numbers
      const payload = {
        ...form,
        unitPrice:        Number(form.unitPrice),
        sellingPrice:     Number(form.sellingPrice),
        quantityInStock:  form.quantityInStock ? Number(form.quantityInStock) : 0,
        minimumStockLevel: form.minimumStockLevel ? Number(form.minimumStockLevel) : 10,
      };

      await api.post('/drugs', payload);
      toast.success('Drug added successfully');
      navigate('/drugs');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add drug');
    } finally {
      setLoading(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <PageHeader
      title="Add New Drug"
      subtitle="Register a new pharmaceutical product in the inventory"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Drug Inventory', href: '/drugs' },
        { label: 'Add Drug' },
      ]}
    >
      <form onSubmit={handleSubmit} className="bg-white border border-neutral-200 rounded-xl p-6 max-w-4xl">

        {/* ─── Section: Basic Information ───────────────────────────────────── */}
        <h3 className="text-lg font-semibold text-neutral-800 mb-4">
          Basic Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Drug Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            required
            placeholder="e.g. Paracetamol"
          />
          <Input
            label="Generic Name"
            name="genericName"
            value={form.genericName}
            onChange={handleChange}
            placeholder="e.g. Acetaminophen"
          />
          <Input
            label="Brand Name"
            name="brand"
            value={form.brand}
            onChange={handleChange}
            placeholder="e.g. Emzor"
          />
          <Select
            label="Category"
            name="category"
            value={form.category}
            onChange={handleChange}
            error={errors.category}
            required
            placeholder="Select category"
            options={categories.map((c) => ({ value: c._id, label: c.name }))}
          />
          <Select
            label="Dosage Form"
            name="dosageForm"
            value={form.dosageForm}
            onChange={handleChange}
            options={DOSAGE_FORMS}
          />
          <Input
            label="Strength"
            name="strength"
            value={form.strength}
            onChange={handleChange}
            placeholder="e.g. 500mg"
          />
          <Select
            label="Unit"
            name="unit"
            value={form.unit}
            onChange={handleChange}
            options={UNITS}
          />
          <Select
            label="Storage Condition"
            name="storageCondition"
            value={form.storageCondition}
            onChange={handleChange}
            options={STORAGE_CONDITIONS}
          />
        </div>

        {/* ─── Section: Batch & Supplier ────────────────────────────────────── */}
        <h3 className="text-lg font-semibold text-neutral-800 mt-8 mb-4">
          Batch & Supplier
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Batch Number"
            name="batchNumber"
            value={form.batchNumber}
            onChange={handleChange}
            placeholder="e.g. BN-2025-001"
          />
          <Select
            label="Supplier"
            name="supplier"
            value={form.supplier}
            onChange={handleChange}
            placeholder="Select supplier"
            options={suppliers.map((s) => ({ value: s._id, label: s.name }))}
          />
        </div>

        {/* ─── Section: Pricing & Stock ─────────────────────────────────────── */}
        <h3 className="text-lg font-semibold text-neutral-800 mt-8 mb-4">
          Pricing & Stock
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Unit / Purchase Price (₦)"
            name="unitPrice"
            type="number"
            step="0.01"
            value={form.unitPrice}
            onChange={handleChange}
            error={errors.unitPrice}
            required
            placeholder="0.00"
          />
          <Input
            label="Selling Price (₦)"
            name="sellingPrice"
            type="number"
            step="0.01"
            value={form.sellingPrice}
            onChange={handleChange}
            error={errors.sellingPrice}
            required
            placeholder="0.00"
          />
          <Input
            label="Initial Quantity in Stock"
            name="quantityInStock"
            type="number"
            value={form.quantityInStock}
            onChange={handleChange}
            error={errors.quantityInStock}
            placeholder="0"
          />
          <Input
            label="Minimum Stock Level (alert threshold)"
            name="minimumStockLevel"
            type="number"
            value={form.minimumStockLevel}
            onChange={handleChange}
            placeholder="10"
          />
          <Input
            label="Expiry Date"
            name="expiryDate"
            type="date"
            value={form.expiryDate}
            onChange={handleChange}
            error={errors.expiryDate}
            required
          />
          <Input
            label="Manufacturing Date"
            name="manufacturingDate"
            type="date"
            value={form.manufacturingDate}
            onChange={handleChange}
          />
        </div>

        {/* ─── Section: Description ─────────────────────────────────────────── */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-neutral-700 mb-1">
            Description / Notes
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm
                       focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none
                       placeholder-neutral-400"
            placeholder="Additional notes about the drug (storage tips, interactions, etc.)"
          />
        </div>

        {/* ─── Action buttons ───────────────────────────────────────────────── */}
        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-neutral-200">
          <Button
            variant="secondary"
            type="button"
            onClick={() => navigate('/drugs')}
          >
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Add Drug
          </Button>
        </div>
      </form>
    </PageHeader>
  );
}
