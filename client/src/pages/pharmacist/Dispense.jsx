import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlusIcon,
  TrashIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';

/**
 * Dispense — Record a new dispensing transaction
 * ──────────────────────────────────────────────────────────────────────────────
 * Defence note for students:
 *   This is the most operationally critical page in the pharmacy system.
 *   It demonstrates several real-world safeguards:
 *
 *   1. OVER-DISPENSING PREVENTION (PRD §13):
 *      Before the form can be submitted, each line item is validated
 *      against the current stock level. If any drug's requested quantity
 *      exceeds available quantityInStock, the submit button is disabled
 *      and a per-line error is shown. The backend performs an atomic
 *      findOneAndUpdate with a conditional (quantityInStock >= requested)
 *      as a second safety net against race conditions.
 *
 *   2. EXPIRED DRUG BLOCK (PRD §12):
 *      Expired drugs are excluded from the drug selector dropdown so
 *      the pharmacist cannot accidentally dispense them.
 *
 *   3. DYNAMIC LINE ITEMS:
 *      A single dispensing transaction can contain multiple drugs.
 *      Each row is an independent item with its own drug selector,
 *      quantity, and auto-calculated line total. Rows can be added
 *      or removed dynamically.
 *
 *   4. AUTO-CALCULATION:
 *      Line total = quantity × sellingPrice.
 *      Grand total = sum of all line totals.
 *      These are computed on every render so the numbers are always
 *      in sync with the current form state.
 *
 * API contract:
 *   POST /dispensing
 *   Body: {
 *     patientName, patientID, patientPhone, prescribedBy,
 *     items: [{ drug, quantity }],
 *     paymentMethod, notes
 *   }
 *   → { success: true, dispensing: { _id, dispensingCode, ... } }
 *
 *   GET /drugs?limit=500  — fetch all active, non-expired drugs
 */

// ─── Constants ───────────────────────────────────────────────────────────────

/** Payment methods from PRD DispensingRecord.paymentMethod enum */
const PAYMENT_METHODS = [
  { value: 'Cash',       label: 'Cash' },
  { value: 'Card',       label: 'Card' },
  { value: 'Insurance',  label: 'Insurance' },
  { value: 'NHIS',       label: 'NHIS' },
  { value: 'Free',       label: 'Free (No Charge)' },
];

/** Empty row template for a new drug line item */
const emptyLine = () => ({
  id: Date.now() + Math.random(),   // unique key for React list
  drugId: '',
  drugName: '',
  strength: '',
  unit: '',
  unitPrice: 0,
  sellingPrice: 0,
  quantityInStock: 0,
  expiryDate: '',
  quantity: '',
});

export default function Dispense() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // ─── Available drugs (fetched from API, excludes expired) ──────────────
  const [allDrugs, setAllDrugs] = useState([]);
  const [drugsLoading, setDrugsLoading] = useState(true);

  // ─── Patient information ───────────────────────────────────────────────
  const [patientName, setPatientName] = useState('');
  const [patientID, setPatientID] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [prescribedBy, setPrescribedBy] = useState('');

  // ─── Dynamic line items ────────────────────────────────────────────────
  const [lines, setLines] = useState([emptyLine()]);

  // ─── Transaction metadata ──────────────────────────────────────────────
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ─── Fetch active, non-expired drugs for the selector ──────────────────
  useEffect(() => {
    const fetchDrugs = async () => {
      try {
        const { data } = await api.get('/drugs', { params: { limit: 500 } });
        const drugs = data.drugs || [];

        // Filter out expired drugs — PRD: "Prevent Dispensing Expired Drugs"
        const today = new Date();
        const active = drugs.filter(
          (d) => d.isActive !== false && (!d.expiryDate || new Date(d.expiryDate) >= today)
        );
        setAllDrugs(active);
      } catch {
        toast.error('Failed to load drug list');
      } finally {
        setDrugsLoading(false);
      }
    };
    fetchDrugs();
  }, []);

  // ─── Line item handlers ────────────────────────────────────────────────

  /**
   * When a drug is selected from the dropdown, auto-fill the row with
   * the drug's current stock, selling price, unit, and expiry date.
   */
  const handleDrugSelect = (lineId, drugId) => {
    const drug = allDrugs.find((d) => d._id === drugId);
    if (!drug) return;

    setLines((prev) =>
      prev.map((line) =>
        line.id === lineId
          ? {
              ...line,
              drugId:           drug._id,
              drugName:         drug.name,
              strength:         drug.strength || '',
              unit:             drug.unit || '',
              unitPrice:        drug.unitPrice || 0,
              sellingPrice:     drug.sellingPrice || 0,
              quantityInStock:  drug.quantityInStock || 0,
              expiryDate:       drug.expiryDate || '',
              quantity:         '',   // reset quantity on drug change
            }
          : line
      )
    );
  };

  /** Update quantity for a specific line */
  const handleQuantityChange = (lineId, value) => {
    setLines((prev) =>
      prev.map((line) =>
        line.id === lineId ? { ...line, quantity: value } : line
      )
    );
  };

  /** Remove a line item (minimum 1 line must remain) */
  const removeLine = (lineId) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((line) => line.id !== lineId));
  };

  /** Add a new empty line */
  const addLine = () => {
    setLines((prev) => [...prev, emptyLine()]);
  };

  // ─── Computed values ───────────────────────────────────────────────────

  /**
   * Check if any line has a validation error.
   * This is used to disable the submit button and show per-line warnings.
   *
   * Defence note: The primary guard is "quantity > quantityInStock".
   * We also check for zero/negative quantities and missing drug selection.
   */
  const lineErrors = lines.map((line) => {
    if (!line.drugId) return '';
    const qty = Number(line.quantity);
    if (!qty || qty <= 0) return 'Quantity must be at least 1';
    if (qty > line.quantityInStock)
      return `Insufficient stock. Available: ${line.quantityInStock} ${line.unit}`;
    return '';
  });

  const hasErrors = lineErrors.some((err) => err !== '');
  const isFormValid =
    patientName.trim() &&
    lines.some((l) => l.drugId && Number(l.quantity) > 0) &&
    !hasErrors;

  /** Grand total = sum of (quantity × sellingPrice) for all valid lines */
  const grandTotal = lines.reduce((sum, line) => {
    const qty = Number(line.quantity) || 0;
    return sum + qty * line.sellingPrice;
  }, 0);

  // ─── Form submission ───────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Frontend validation gate
    if (!patientName.trim()) {
      toast.error('Patient name is required');
      return;
    }
    if (hasErrors) {
      toast.error('Please fix stock quantity errors before submitting');
      return;
    }

    // Build items array — only include lines with a selected drug and valid qty
    const items = lines
      .filter((line) => line.drugId && Number(line.quantity) > 0)
      .map((line) => ({
        drug:     line.drugId,
        quantity: Number(line.quantity),
      }));

    if (items.length === 0) {
      toast.error('Add at least one drug to dispense');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        patientName:   patientName.trim(),
        patientID:     patientID.trim(),
        patientPhone:  patientPhone.trim(),
        prescribedBy:  prescribedBy.trim(),
        items,
        paymentMethod,
        notes:         notes.trim(),
      };

      const { data } = await api.post('/dispensing', payload);

      toast.success('Dispensing recorded successfully');
      // Redirect to the dispensing receipt page
      navigate(`/dispensing/${data.dispensing?._id || data._id}/receipt`);
    } catch (err) {
      // Display the specific backend error (e.g. "Insufficient stock for Paracetamol")
      toast.error(err.response?.data?.message || 'Failed to record dispensing');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Loading state ─────────────────────────────────────────────────────
  if (drugsLoading) {
    return <Spinner fullPage text="Loading drug inventory..." />;
  }

  // ─── Render ────────────────────────────────────────────────────────────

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
      <form onSubmit={handleSubmit} className="max-w-5xl">

        {/* ════════════════════════════════════════════════════════════════════
            Section 1 — Patient Information
            Defence note: Patient name is the only required field. The patientID
            field is optional and is used in hospitals that have an external
            patient management system. In community pharmacies it is often left blank.
           ════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-neutral-200 rounded-xl p-6 mb-6">
          <h3 className="text-lg font-semibold text-neutral-800 mb-4">
            Patient Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Patient Name"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              required
              placeholder="Full name"
            />
            <Input
              label="Patient ID"
              value={patientID}
              onChange={(e) => setPatientID(e.target.value)}
              placeholder="Optional — hospital ID"
            />
            <Input
              label="Phone Number"
              value={patientPhone}
              onChange={(e) => setPatientPhone(e.target.value)}
              placeholder="e.g. 08012345678"
            />
            <Input
              label="Prescribed By"
              value={prescribedBy}
              onChange={(e) => setPrescribedBy(e.target.value)}
              placeholder="Doctor's name"
            />
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            Section 2 — Drug Items (Dynamic Line Items)
            Defence note: Each row represents one drug being dispensed. The
            pharmacist can add or remove rows. When a drug is selected, the
            row auto-fills with current stock and price data. The quantity
            field is validated against available stock in real-time.
           ════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-neutral-200 rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-neutral-800">
              Drugs to Dispense
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addLine}
              icon={PlusIcon}
            >
              Add Drug
            </Button>
          </div>

          <div className="space-y-4">
            {lines.map((line, index) => {
              const error = lineErrors[index];
              const lineTotal = (Number(line.quantity) || 0) * line.sellingPrice;

              return (
                <div
                  key={line.id}
                  className={`border rounded-lg p-4 transition-colors ${
                    error
                      ? 'border-status-danger/40 bg-red-50/30'
                      : 'border-neutral-200 bg-neutral-50/50'
                  }`}
                >
                  {/* Line header — row number + remove button */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wide">
                      Item #{index + 1}
                    </span>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        className="p-1 text-neutral-400 hover:text-status-danger transition-colors"
                        title="Remove this drug"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    {/* Drug selector — fills entire width on mobile, 4 cols on desktop */}
                    <div className="md:col-span-4">
                      <label className="block text-xs font-medium text-neutral-600 mb-1">
                        Drug *
                      </label>
                      <select
                        value={line.drugId}
                        onChange={(e) => handleDrugSelect(line.id, e.target.value)}
                        className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm
                                   focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      >
                        <option value="">Select drug...</option>
                        {allDrugs.map((drug) => (
                          <option key={drug._id} value={drug._id}>
                            {drug.name} ({drug.drugCode}) — {drug.strength || drug.dosageForm}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Available stock — read-only display */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-neutral-600 mb-1">
                        Available Stock
                      </label>
                      <div className={`px-3 py-2 rounded-lg text-sm font-medium ${
                        line.drugId
                          ? line.quantityInStock === 0
                            ? 'bg-red-50 text-status-danger'
                            : line.quantityInStock <= 10
                            ? 'bg-warning-light text-warning-dark'
                            : 'bg-accent-light text-accent-dark'
                          : 'bg-neutral-100 text-neutral-400'
                      }`}>
                        {line.drugId
                          ? `${line.quantityInStock} ${line.unit}`
                          : '—'}
                      </div>
                    </div>

                    {/* Quantity input — the critical validation field */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-neutral-600 mb-1">
                        Quantity *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={line.quantityInStock || undefined}
                        value={line.quantity}
                        onChange={(e) => handleQuantityChange(line.id, e.target.value)}
                        disabled={!line.drugId}
                        className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm
                                   focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none
                                   disabled:bg-neutral-100 disabled:text-neutral-400"
                        placeholder="0"
                      />
                    </div>

                    {/* Unit price — read-only */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-neutral-600 mb-1">
                        Unit Price
                      </label>
                      <div className="px-3 py-2 rounded-lg text-sm bg-neutral-100 text-neutral-600">
                        {line.drugId
                          ? `₦${Number(line.sellingPrice).toLocaleString()}`
                          : '—'}
                      </div>
                    </div>

                    {/* Line total — auto-calculated */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-neutral-600 mb-1">
                        Line Total
                      </label>
                      <div className={`px-3 py-2 rounded-lg text-sm font-semibold ${
                        lineTotal > 0 ? 'bg-primary-pale text-primary' : 'bg-neutral-100 text-neutral-400'
                      }`}>
                        {lineTotal > 0 ? `₦${lineTotal.toLocaleString()}` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Per-line validation error — shown when qty > stock */}
                  {error && (
                    <div className="flex items-center gap-2 mt-3 text-sm text-status-danger">
                      <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Grand total bar */}
          <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between">
            <span className="text-sm font-medium text-neutral-500">
              {lines.filter((l) => l.drugId && Number(l.quantity) > 0).length} drug(s) selected
            </span>
            <div className="text-right">
              <p className="text-xs text-neutral-400 mb-0.5">Grand Total</p>
              <p className="text-2xl font-bold text-primary">
                ₦{grandTotal.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            Section 3 — Payment & Notes
           ════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-neutral-200 rounded-xl p-6 mb-6">
          <h3 className="text-lg font-semibold text-neutral-800 mb-4">
            Payment & Notes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Payment Method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              options={PAYMENT_METHODS}
            />
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm
                           focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                placeholder="Optional notes about this dispensing..."
              />
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            Section 4 — Submit
            Defence note: The submit button is disabled when:
              1. Any line has a stock validation error (qty > available)
              2. Patient name is empty
              3. No drug lines have a valid selection
            This three-layered validation (client → per-line → backend atomic)
            is a key defense talking point for the dispensing workflow.
           ════════════════════════════════════════════════════════════════════ */}
        <div className="flex justify-end gap-3">
          <Button
            variant="secondary"
            type="button"
            onClick={() => navigate('/dispensing')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={!isFormValid}
            icon={CheckCircleIcon}
          >
            Record Dispensing
          </Button>
        </div>
      </form>
    </PageHeader>
  );
}
