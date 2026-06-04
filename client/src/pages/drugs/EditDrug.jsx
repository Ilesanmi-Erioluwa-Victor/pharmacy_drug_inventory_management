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
 * EditDrug — Edit an existing drug entry
 *
 * PUT /drugs/:id
 */
export default function EditDrug() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});

  useEffect(() => {
    Promise.all([
      api.get(`/drugs/${id}`),
      api.get('/categories'),
      api.get('/suppliers'),
    ]).then(([drugRes, catRes, supRes]) => {
      const drug = drugRes.data.drug || drugRes.data;
      setForm({
        name: drug.name || '',
        genericName: drug.genericName || '',
        category: drug.category?._id || drug.category || '',
        dosageForm: drug.dosageForm || 'tablet',
        strength: drug.strength || '',
        batchNumber: drug.batchNumber || '',
        manufacturer: drug.manufacturer || '',
        supplier: drug.supplier?._id || drug.supplier || '',
        unit: drug.unit || 'tablets',
        unitPrice: drug.unitPrice || '',
        sellingPrice: drug.sellingPrice || '',
        minimumStockLevel: drug.minimumStockLevel || '',
        expiryDate: drug.expiryDate ? drug.expiryDate.split('T')[0] : '',
        location: drug.location || '',
        description: drug.description || '',
      });
      setCategories(catRes.data.categories || catRes.data);
      setSuppliers(supRes.data.suppliers || supRes.data);
    }).catch(() => {
      toast.error('Failed to load drug data');
      navigate('/drugs');
    }).finally(() => setLoading(false));
  }, [id, navigate]);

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
    if (!form.unitPrice || Number(form.unitPrice) < 0) newErrors.unitPrice = 'Valid cost price is required';
    if (!form.sellingPrice || Number(form.sellingPrice) < 0) newErrors.sellingPrice = 'Valid selling price is required';
    if (!form.expiryDate) newErrors.expiryDate = 'Expiry date is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        unitPrice: Number(form.unitPrice),
        sellingPrice: Number(form.sellingPrice),
        minimumStockLevel: Number(form.minimumStockLevel) || 10,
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

  if (loading) return <Spinner fullPage text="Loading drug data..." />;

  return (
    <PageHeader
      title="Edit Drug"
      subtitle={`Editing: ${form.name}`}
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Drug Inventory', href: '/drugs' },
        { label: form.name, href: `/drugs/${id}` },
        { label: 'Edit' },
      ]}
    >
      <form onSubmit={handleSubmit} className="card p-6 max-w-4xl">
        <h3 className="text-lg font-semibold text-neutral-900 mb-4">Basic Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Drug Name" name="name" value={form.name} onChange={handleChange} error={errors.name} required />
          <Input label="Generic Name" name="genericName" value={form.genericName} onChange={handleChange} />
          <Select label="Category" name="category" value={form.category} onChange={handleChange} error={errors.category} required placeholder="Select category" options={categories.map((c) => ({ value: c._id, label: c.name }))} />
          <Select label="Dosage Form" name="dosageForm" value={form.dosageForm} onChange={handleChange} options={dosageForms} />
          <Input label="Strength" name="strength" value={form.strength} onChange={handleChange} placeholder="e.g. 500mg" />
          <Input label="Unit" name="unit" value={form.unit} onChange={handleChange} />
        </div>

        <h3 className="text-lg font-semibold text-neutral-900 mt-6 mb-4">Batch & Supply</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Batch Number" name="batchNumber" value={form.batchNumber} onChange={handleChange} error={errors.batchNumber} required />
          <Input label="Manufacturer" name="manufacturer" value={form.manufacturer} onChange={handleChange} />
          <Select label="Supplier" name="supplier" value={form.supplier} onChange={handleChange} placeholder="Select supplier" options={suppliers.map((s) => ({ value: s._id, label: s.name }))} />
          <Input label="Storage Location" name="location" value={form.location} onChange={handleChange} />
        </div>

        <h3 className="text-lg font-semibold text-neutral-900 mt-6 mb-4">Pricing</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Reorder Level" name="minimumStockLevel" type="number" value={form.minimumStockLevel} onChange={handleChange} placeholder="10" />
          <Input label="Cost Price (₦)" name="unitPrice" type="number" step="0.01" value={form.unitPrice} onChange={handleChange} error={errors.unitPrice} required />
          <Input label="Selling Price (₦)" name="sellingPrice" type="number" step="0.01" value={form.sellingPrice} onChange={handleChange} error={errors.sellingPrice} required />
          <Input label="Expiry Date" name="expiryDate" type="date" value={form.expiryDate} onChange={handleChange} error={errors.expiryDate} required />
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-neutral-700 mb-1">Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={3} className="input-field w-full" />
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-neutral-200">
          <Button variant="secondary" onClick={() => navigate(`/drugs/${id}`)}>Cancel</Button>
          <Button type="submit" loading={saving}>Save Changes</Button>
        </div>
      </form>
    </PageHeader>
  );
}
