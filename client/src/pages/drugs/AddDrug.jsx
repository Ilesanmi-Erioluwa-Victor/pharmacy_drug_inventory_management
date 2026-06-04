import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CubeIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';

/**
 * AddDrug — Create a new drug entry
 *
 * POST /drugs
 * Fields: name, genericName, category, dosageForm, strength, batchNumber,
 *         manufacturer, supplier, quantity, unit, costPrice, sellingPrice,
 *         reorderLevel, expiryDate, location, description
 */
export default function AddDrug() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState({
    name: '',
    genericName: '',
    category: '',
    dosageForm: 'Tablet',
    strength: '',
    batchNumber: '',
    manufacturer: '',
    supplier: '',
    quantity: '',
    unit: 'tablets',
    costPrice: '',
    sellingPrice: '',
    minimumStockLevel: '',
    expiryDate: '',
    location: '',
    description: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/suppliers'),
    ]).then(([catRes, supRes]) => {
      setCategories(catRes.data.categories || catRes.data);
      setSuppliers(supRes.data.suppliers || supRes.data);
    }).catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Drug name is required';
    if (!form.category) newErrors.category = 'Category is required';
    if (!form.batchNumber.trim()) newErrors.batchNumber = 'Batch number is required';
    if (!form.quantity || Number(form.quantity) < 0) newErrors.quantity = 'Valid quantity is required';
    if (!form.costPrice || Number(form.costPrice) < 0) newErrors.costPrice = 'Valid cost price is required';
    if (!form.sellingPrice || Number(form.sellingPrice) < 0) newErrors.sellingPrice = 'Valid selling price is required';
    if (!form.expiryDate) newErrors.expiryDate = 'Expiry date is required';
    if (form.sellingPrice && form.costPrice && Number(form.sellingPrice) < Number(form.costPrice)) {
      newErrors.sellingPrice = 'Selling price should be >= cost price';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = {
        ...form,
        quantity: Number(form.quantity),
        unitPrice: Number(form.costPrice),
        sellingPrice: Number(form.sellingPrice),
        minimumStockLevel: Number(form.minimumStockLevel) || 10,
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

  const dosageForms = [
    { value: 'Tablet', label: 'Tablet' },
    { value: 'Capsule', label: 'Capsule' },
    { value: 'Syrup', label: 'Syrup' },
    { value: 'Injection', label: 'Injection' },
    { value: 'Cream', label: 'Cream' },
    { value: 'Drops', label: 'Drops' },
    { value: 'Inhaler', label: 'Inhaler' },
    { value: 'Suppository', label: 'Suppository' },
    { value: 'Patch', label: 'Patch' },
    { value: 'Other', label: 'Other' },
  ];

  const units = [
    { value: 'tablets', label: 'Tablets' },
    { value: 'capsules', label: 'Capsules' },
    { value: 'bottles', label: 'Bottles' },
    { value: 'tubes', label: 'Tubes' },
    { value: 'vials', label: 'Vials' },
    { value: 'ampoules', label: 'Ampoules' },
    { value: 'sachets', label: 'Sachets' },
    { value: 'pieces', label: 'Pieces' },
  ];

  return (
    <PageHeader
      title="Add New Drug"
      subtitle="Register a new pharmaceutical product"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Drug Inventory', href: '/drugs' },
        { label: 'Add Drug' },
      ]}
    >
      <form onSubmit={handleSubmit} className="card p-6 max-w-4xl">
        {/* Basic Information */}
        <h3 className="text-lg font-semibold text-neutral-900 mb-4">Basic Information</h3>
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
            options={dosageForms}
          />
          <Input
            label="Strength"
            name="strength"
            value={form.strength}
            onChange={handleChange}
            placeholder="e.g. 500mg"
          />
          <Input
            label="Unit"
            name="unit"
            value={form.unit}
            onChange={handleChange}
            options={units}
            placeholder="e.g. tablets"
          />
        </div>

        {/* Batch & Supply */}
        <h3 className="text-lg font-semibold text-neutral-900 mt-6 mb-4">Batch & Supply</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Batch Number"
            name="batchNumber"
            value={form.batchNumber}
            onChange={handleChange}
            error={errors.batchNumber}
            required
            placeholder="e.g. BN-2024-001"
          />
          <Input
            label="Manufacturer"
            name="manufacturer"
            value={form.manufacturer}
            onChange={handleChange}
            placeholder="e.g. Emzor Pharmaceutical"
          />
          <Select
            label="Supplier"
            name="supplier"
            value={form.supplier}
            onChange={handleChange}
            placeholder="Select supplier"
            options={suppliers.map((s) => ({ value: s._id, label: s.name }))}
          />
          <Input
            label="Storage Location"
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="e.g. Shelf A3"
          />
        </div>

        {/* Pricing & Stock */}
        <h3 className="text-lg font-semibold text-neutral-900 mt-6 mb-4">Pricing & Stock</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Quantity"
            name="quantity"
            type="number"
            value={form.quantity}
            onChange={handleChange}
            error={errors.quantity}
            required
            placeholder="0"
          />
          <Input
            label="Reorder Level"
            name="minimumStockLevel"
            type="number"
            value={form.minimumStockLevel}
            onChange={handleChange}
            placeholder="10"
          />
          <Input
            label="Cost Price (₦)"
            name="costPrice"
            type="number"
            step="0.01"
            value={form.costPrice}
            onChange={handleChange}
            error={errors.costPrice}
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
            label="Expiry Date"
            name="expiryDate"
            type="date"
            value={form.expiryDate}
            onChange={handleChange}
            error={errors.expiryDate}
            required
          />
        </div>

        {/* Description */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-neutral-700 mb-1">Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            className="input-field w-full"
            placeholder="Additional notes about the drug..."
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-neutral-200">
          <Button variant="secondary" onClick={() => navigate('/drugs')}>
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
