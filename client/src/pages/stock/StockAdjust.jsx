import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

/**
 * StockAdjust — Adjust stock quantity with reason
 *
 * POST /stock/adjust
 * Body: { drugId, type, quantity, reason, notes }
 *
 * Defence note:
 *   Stock adjustments are used to correct inventory discrepancies found
 *   during physical counts. The type can be "Adjustment" (normal correction)
 *   or "Damage Write-Off" (for damaged/lost stock). Both create a
 *   StockMovement record and update the drug's quantityInStock.
 */
export default function StockAdjust() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [drugs, setDrugs] = useState([]);
  const [form, setForm] = useState({
    drugId: '',
    type: 'Adjustment',
    adjustAction: 'reduce',
    quantity: '',
    reason: '',
    notes: '',
  });

  useEffect(() => {
    api.get('/drugs?limit=500')
      .then((res) => setDrugs(res.data.drugs || res.data || []))
      .catch(() => toast.error('Failed to load drugs'))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.drugId || !form.quantity || Number(form.quantity) <= 0 || !form.reason.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/stock/adjust', {
        drugId: form.drugId,
        adjustmentType: form.adjustAction,
        quantity: Math.abs(Number(form.quantity)),
        reason: form.reason,
        notes: form.notes,
      });
      toast.success('Stock adjusted successfully');
      navigate('/stock/history');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to adjust stock');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner fullPage text="Loading drugs..." />;

  return (
    <PageHeader
      title="Stock Adjustment"
      subtitle="Correct stock levels or write off damaged goods"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Stock Management', href: '/stock/history' },
        { label: 'Adjust Stock' },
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
                  {drug.drugCode} — {drug.name} (Stock: {drug.quantityInStock})
                </option>
              ))}
            </select>
          </div>

          {/* Adjustment Type */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Type</label>
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              className="input-field w-full"
            >
              <option value="Adjustment">Stock Adjustment</option>
              <option value="Damage Write-Off">Damage Write-Off</option>
            </select>
          </div>

          {/* Add / Reduce Toggle */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Action</label>
            <div className="flex gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="adjustAction"
                  value="reduce"
                  checked={form.adjustAction === 'reduce'}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary"
                />
                <span className="text-sm text-neutral-700">Reduce Stock</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="adjustAction"
                  value="add"
                  checked={form.adjustAction === 'add'}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary"
                />
                <span className="text-sm text-neutral-700">Add Stock</span>
              </label>
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Quantity <span className="text-status-danger">*</span>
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

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Reason <span className="text-status-danger">*</span>
            </label>
            <select
              name="reason"
              value={form.reason}
              onChange={handleChange}
              required
              className="input-field w-full"
            >
              <option value="">Select a reason...</option>
              <option value="Damaged goods">Damaged goods</option>
              <option value="Stock count correction">Stock count correction</option>
              <option value="Returned to supplier">Returned to supplier</option>
              <option value="Expired goods">Expired goods</option>
              <option value="Theft / Loss">Theft / Loss</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Additional Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={3}
              placeholder="Optional details..."
              className="input-field w-full"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-neutral-200">
          <Button variant="secondary" onClick={() => navigate('/stock/history')}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} variant={form.type === 'Damage Write-Off' ? 'danger' : 'primary'}>
            {form.type === 'Damage Write-Off' ? 'Write Off Stock' : 'Adjust Stock'}
          </Button>
        </div>
      </form>
    </PageHeader>
  );
}
