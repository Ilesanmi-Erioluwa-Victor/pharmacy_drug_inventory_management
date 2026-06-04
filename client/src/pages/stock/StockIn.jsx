import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpTrayIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

/**
 * StockIn — Record a new stock arrival (restock)
 *
 * POST /stock/in
 * Body: { drugId, quantity, supplierId, invoiceNumber, date, notes }
 *
 * Defence note:
 *   This form demonstrates the "Stock In" workflow — when new inventory
 *   arrives from a supplier. On submit, a StockMovement record is created
 *   with type "Stock In", and the drug's quantityInStock is atomically
 *   incremented. The previousStock and newStock values are recorded for
 *   the audit trail.
 */
export default function StockIn() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [drugs, setDrugs] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState({
    drugId: '',
    quantity: '',
    supplierId: '',
    invoiceNumber: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  useEffect(() => {
    Promise.all([
      api.get('/drugs?limit=500'),
      api.get('/suppliers'),
    ])
      .then(([drugRes, supRes]) => {
        setDrugs(drugRes.data.drugs || drugRes.data || []);
        setSuppliers(supRes.data.suppliers || supRes.data || []);
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.drugId || !form.quantity || Number(form.quantity) <= 0) {
      toast.error('Please select a drug and enter a valid quantity');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/stock/in', {
        drugId: form.drugId,
        quantity: Number(form.quantity),
        supplierId: form.supplierId || undefined,
        invoiceNumber: form.invoiceNumber,
        date: form.date,
        notes: form.notes,
      });
      toast.success('Stock added successfully');
      navigate('/stock/history');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add stock');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner fullPage text="Loading drugs..." />;

  return (
    <PageHeader
      title="Stock In"
      subtitle="Record new stock arrival from supplier"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Stock Management', href: '/stock/history' },
        { label: 'Stock In' },
      ]}
    >
      <form onSubmit={handleSubmit} className="card p-6 max-w-2xl">
        <div className="space-y-4">
          {/* Drug Selector */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Drug <span className="text-status-danger">*</span>
            </label>
            <select
              name="drugId"
              value={form.drugId}
              onChange={handleChange}
              required
              className="input-field w-full"
            >
              <option value="">Select a drug...</option>
              {drugs.map((drug) => (
                <option key={drug._id} value={drug._id}>
                  {drug.drugCode} — {drug.name} ({drug.dosageForm})
                </option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Quantity to Add <span className="text-status-danger">*</span>
            </label>
            <input
              name="quantity"
              type="number"
              min="1"
              value={form.quantity}
              onChange={handleChange}
              required
              placeholder="Enter quantity"
              className="input-field w-full"
            />
          </div>

          {/* Supplier */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Supplier</label>
            <select
              name="supplierId"
              value={form.supplierId}
              onChange={handleChange}
              className="input-field w-full"
            >
              <option value="">Select supplier (optional)</option>
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Invoice Number */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Invoice / PO Number</label>
            <input
              name="invoiceNumber"
              value={form.invoiceNumber}
              onChange={handleChange}
              placeholder="e.g. INV-2025-001"
              className="input-field w-full"
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Date of Receipt</label>
            <input
              name="date"
              type="date"
              value={form.date}
              onChange={handleChange}
              className="input-field w-full"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={3}
              placeholder="Additional notes about this stock receipt..."
              className="input-field w-full"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-neutral-200">
          <Button variant="secondary" onClick={() => navigate('/stock/history')}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} icon={ArrowUpTrayIcon}>
            Record Stock In
          </Button>
        </div>
      </form>
    </PageHeader>
  );
}
