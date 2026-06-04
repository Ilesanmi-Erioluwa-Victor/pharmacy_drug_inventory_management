import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

/**
 * Dispense — Record a new dispensing transaction
 *
 * POST /dispensing
 * Body: { patientName, patientID, patientPhone, prescribedBy, items, paymentMethod, notes }
 *
 * Defence note:
 *   This is the most operationally critical page. It enforces:
 *   1. Cannot dispense expired drugs (filtered from dropdown)
 *   2. Cannot dispense more than available stock (validated per line)
 *   3. Each line auto-fills stock, price from the selected drug
 *   4. Grand total is auto-calculated
 *   5. Backend uses atomic findOneAndUpdate to prevent race conditions
 */
export default function Dispense() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [drugs, setDrugs] = useState([]);

  const [patientName, setPatientName] = useState('');
  const [patientID, setPatientID] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [prescribedBy, setPrescribedBy] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [notes, setNotes] = useState('');

  const emptyLine = () => ({
    id: Date.now(),
    drugId: '',
    drugName: '',
    unit: '',
    unitPrice: 0,
    currentStock: 0,
    quantity: '',
  });

  const [lines, setLines] = useState([emptyLine()]);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    api.get('/drugs?limit=500')
      .then((res) => {
        const allDrugs = res.data.drugs || res.data || [];
        setDrugs(allDrugs.filter((d) => d.expiryDate >= today && d.quantityInStock > 0));
      })
      .catch(() => toast.error('Failed to load drugs'))
      .finally(() => setLoading(false));
  }, []);

  const handleDrugSelect = (lineId, drugId) => {
    const drug = drugs.find((d) => d._id === drugId);
    if (!drug) return;
    setLines((prev) =>
      prev.map((line) =>
        line.id === lineId
          ? { ...line, drugId: drug._id, drugName: drug.name, unit: drug.unit, unitPrice: drug.sellingPrice, currentStock: drug.quantityInStock, quantity: '' }
          : line
      )
    );
  };

  const handleQtyChange = (lineId, qty) => {
    setLines((prev) =>
      prev.map((line) => (line.id === lineId ? { ...line, quantity: qty } : line))
    );
  };

  const addLine = () => setLines((prev) => [...prev, emptyLine()]);

  const removeLine = (lineId) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((line) => line.id !== lineId));
  };

  const grandTotal = lines.reduce((sum, line) => {
    const qty = Number(line.quantity) || 0;
    return sum + qty * line.unitPrice;
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patientName.trim()) {
      toast.error('Patient name is required');
      return;
    }
    const items = lines
      .filter((l) => l.drugId && Number(l.quantity) > 0)
      .map((l) => ({ drug: l.drugId, quantity: Number(l.quantity) }));

    if (items.length === 0) {
      toast.error('Add at least one drug to dispense');
      return;
    }

    for (const line of lines) {
      if (line.drugId && Number(line.quantity) > line.currentStock) {
        toast.error(`Insufficient stock for ${line.drugName}. Available: ${line.currentStock}`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/dispensing', {
        patientName, patientID, patientPhone, prescribedBy, items, paymentMethod, notes,
      });
      toast.success('Dispensing recorded');
      navigate(`/dispensing/${data.dispensing?._id || data._id}/receipt`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record dispensing');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner fullPage text="Loading drugs..." />;

  return (
    <PageHeader
      title="Record Dispensing"
      subtitle="Dispense medication to a patient"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Dispensing', href: '/dispensing' },
        { label: 'New Dispensing' },
      ]}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Patient Info */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Patient Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Patient Name <span className="text-status-danger">*</span></label>
              <input value={patientName} onChange={(e) => setPatientName(e.target.value)} required className="input-field w-full" placeholder="Full name" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Patient ID</label>
              <input value={patientID} onChange={(e) => setPatientID(e.target.value)} className="input-field w-full" placeholder="Optional" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
              <input value={patientPhone} onChange={(e) => setPatientPhone(e.target.value)} className="input-field w-full" placeholder="08012345678" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Prescribed By</label>
              <input value={prescribedBy} onChange={(e) => setPrescribedBy(e.target.value)} className="input-field w-full" placeholder="Doctor's name" />
            </div>
          </div>
        </div>

        {/* Drug Items */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-neutral-900">Drugs to Dispense</h3>
            <Button type="button" variant="ghost" size="sm" onClick={addLine} icon={PlusIcon}>Add Drug</Button>
          </div>
          <div className="space-y-3">
            {lines.map((line, index) => {
              const overStock = line.drugId && Number(line.quantity) > line.currentStock;
              return (
                <div key={line.id} className={`p-4 rounded-lg border ${overStock ? 'border-status-danger bg-red-50' : 'border-neutral-200 bg-neutral-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-neutral-400 uppercase">Item #{index + 1}</span>
                    {lines.length > 1 && (
                      <button type="button" onClick={() => removeLine(line.id)} className="text-neutral-400 hover:text-status-danger"><TrashIcon className="w-4 h-4" /></button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-5">
                      <label className="text-xs font-medium text-neutral-600 mb-1 block">Drug *</label>
                      <select value={line.drugId} onChange={(e) => handleDrugSelect(line.id, e.target.value)} className="input-field w-full">
                        <option value="">Select drug...</option>
                        {drugs.map((d) => <option key={d._id} value={d._id}>{d.drugCode} — {d.name}</option>)}
                      </select>
                    </div>
                    <div className="md:col-span-3">
                      <label className="text-xs font-medium text-neutral-600 mb-1 block">Available</label>
                      <div className="px-3 py-2 bg-neutral-100 rounded text-sm">{line.drugId ? `${line.currentStock} ${line.unit}` : '—'}</div>
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs font-medium text-neutral-600 mb-1 block">Qty *</label>
                      <input type="number" min="1" max={line.currentStock || undefined} value={line.quantity} onChange={(e) => handleQtyChange(line.id, e.target.value)} disabled={!line.drugId} className="input-field w-full" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs font-medium text-neutral-600 mb-1 block">Total</label>
                      <div className="px-3 py-2 bg-primary-pale rounded text-sm font-semibold text-primary">
                        {line.drugId ? `₦${((Number(line.quantity) || 0) * line.unitPrice).toLocaleString()}` : '—'}
                      </div>
                    </div>
                  </div>
                  {overStock && <p className="text-xs text-status-danger mt-2">Insufficient stock. Available: {line.currentStock}</p>}
                </div>
              );
            })}
          </div>
          <div className="mt-4 pt-4 border-t border-neutral-200 flex justify-between items-center">
            <span className="text-sm text-neutral-500">{lines.filter((l) => l.drugId && Number(l.quantity) > 0).length} item(s)</span>
            <div className="text-right">
              <p className="text-xs text-neutral-400">Grand Total</p>
              <p className="text-2xl font-bold text-primary">₦{grandTotal.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Payment */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Payment</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input-field w-full">
                {['Cash', 'Card', 'Insurance', 'NHIS', 'Free'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Notes</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="input-field w-full" placeholder="Optional..." />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="secondary" type="button" onClick={() => navigate('/dispensing')}>Cancel</Button>
          <Button type="submit" loading={submitting}>Record Dispensing</Button>
        </div>
      </form>
    </PageHeader>
  );
}
