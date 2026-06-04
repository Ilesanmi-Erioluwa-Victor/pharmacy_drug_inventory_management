import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';

/**
 * EditDrug — Update an existing pharmaceutical product
 * ──────────────────────────────────────────────────────────────────────────────
 * Defence note for students:
 *   EditDrug mirrors AddDrug structurally but differs in two key ways:
 *
 *   1. On mount it fetches the current drug record (GET /drugs/:id) and
 *      populates the form state with the existing values. The date fields
 *      are converted from ISO format (2025-06-15T00:00:00.000Z) to the
 *      <input type="date"> value format (2025-06-15) via .split('T')[0].
 *
 *   2. On submit it sends a PUT request (not POST) to update the record
 *      rather than creating a new one. The server overwrites the existing
 *      document fields with the new values.
 *
 *   Both AddDrug and EditDrug share the same dropdown option arrays and
 *   validation rules. In a larger application these would be extracted
 *   into shared constants / utility functions to follow DRY principles.
 *
 * API contract:
 *   GET  /drugs/:id          → { drug: { ... } }
 *   PUT  /drugs/:id          → { success: true, drug: { ... } }
 *   GET  /categories         → { categories: [...] }
 *   GET  /suppliers          → { suppliers: [...] }
 */

// ─── Dropdown option sets (shared with AddDrug) ──────────────────────────────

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

const STORAGE_CONDITIONS = [
  { value: 'Room Temperature', label: 'Room Temperature' },
  { value: 'Refrigerated',     label: 'Refrigerated (2–8 °C)' },
  { value: 'Frozen',           label: 'Frozen (−20 °C)' },
  { value: 'Cool & Dry',       label: 'Cool & Dry' },
];

export default function EditDrug() {
  const { id } = useParams();
  const navigate = useNavigate();

  // ─── State ─────────────────────────────────────────────────────────────
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);   // true until drug data loads
  const [saving, setSaving] = useState(false);     // true while PUT request in flight
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // ─── Load drug data + dropdowns on mount ───────────────────────────────
  useEffect(() => {
    const loadData = async () => {
      try {
        const [drugRes, catRes, supRes] = await Promise.all([
          api.get(`/drugs/${id}`),
          api.get('/categories'),
          api.get('/suppliers'),
        ]);

        const drug = drugRes.data.drug || drugRes.data;

        // Pre-fill form with existing values
        setForm({
          name:              drug.name || '',
          genericName:       drug.genericName || '',
          brand:             drug.brand || '',
          category:          drug.category?._id || drug.category || '',
          supplier:          drug.supplier?._id || drug.supplier || '',
          dosageForm:        drug.dosageForm || 'tablet',
          strength:          drug.strength || '',
          unit:              drug.unit || 'Tablets',
          unitPrice:         drug.unitPrice ?? '',
          sellingPrice:      drug.sellingPrice ?? '',
          quantityInStock:   drug.quantityInStock ?? '',
          minimumStockLevel: drug.minimumStockLevel ?? '',
          // Convert ISO date to input[type=date] format (YYYY-MM-DD)
          expiryDate:        drug.expiryDate ? drug.expiryDate.split('T')[0] : '',
          manufacturingDate: drug.manufacturingDate ? drug.manufacturingDate.split('T')[0] : '',
          batchNumber:       drug.batchNumber || '',
          storageCondition:  drug.storageCondition || 'Room Temperature',
          description:       drug.description || '',
        });

        setCategories(catRes.data.categories || []);
        setSuppliers(supRes.data.suppliers || []);
      } catch {
        toast.error('Failed to load drug data');
        navigate('/drugs');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, navigate]);

  // ─── Input change handler ──────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // ─── Client-side validation ────────────────────────────────────────────
  const validate = () => {
    const errs = {};

    if (!form.name?.trim())       errs.name = 'Drug name is required';
    if (!form.category)           errs.category = 'Category is required';
    if (!form.expiryDate)         errs.expiryDate = 'Expiry date is required';
    if (!form.unitPrice || Number(form.unitPrice) < 0)
      errs.unitPrice = 'Valid unit price is required';
    if (!form.sellingPrice || Number(form.sellingPrice) < 0)
      errs.sellingPrice = 'Valid selling price is required';
    if (form.unitPrice && form.sellingPrice && Number(form.sellingPrice) < Number(form.unitPrice))
      errs.sellingPrice = 'Selling price should be ≥ purchase price';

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

    setSaving(true);
    try {
      const payload = {
        ...form,
        unitPrice:         Number(form.unitPrice),
        sellingPrice:      Number(form.sellingPrice),
        quantityInStock:   form.quantityInStock !== '' ? Number(form.quantityInStock) : 0,
        minimumStockLevel: form.minimumStockLevel !== '' ? Number(form.minimumStockLevel) : 10,
      };

      await api.put(`/drugs/${id}`, payload);
      toast.success('Drug updated successfully');
      navigate(`/drugs/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update drug');
    } finally {
      setSaving(false);
    }
  };

  // ─── Loading state ─────────────────────────────────────────────────────
  if (loading) {
    return <Spinner fullPage text="Loading drug data..." />;
  }

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <PageHeader
      title="Edit Drug"
      subtitle={`Editing: ${form.name || 'Drug'}`}
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Drug Inventory', href: '/drugs' },
        { label: form.name || 'Drug', href: `/drugs/${id}` },
        { label: 'Edit' },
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
          />
          <Input
            label="Generic Name"
            name="genericName"
            value={form.genericName}
            onChange={handleChange}
          />
          <Input
            label="Brand Name"
            name="brand"
            value={form.brand}
            onChange={handleChange}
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
          />
          <Input
            label="Quantity in Stock"
            name="quantityInStock"
            type="number"
            value={form.quantityInStock}
            onChange={handleChange}
          />
          <Input
            label="Minimum Stock Level"
            name="minimumStockLevel"
            type="number"
            value={form.minimumStockLevel}
            onChange={handleChange}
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
                       focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>

        {/* ─── Action buttons ───────────────────────────────────────────────── */}
        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-neutral-200">
          <Button
            variant="secondary"
            type="button"
            onClick={() => navigate(`/drugs/${id}`)}
          >
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save Changes
          </Button>
        </div>
      </form>
    </PageHeader>
  );
}
