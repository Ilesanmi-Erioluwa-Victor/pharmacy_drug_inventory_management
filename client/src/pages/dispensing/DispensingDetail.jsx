import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PrinterIcon } from '@heroicons/react/24/outline';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

/**
 * DispensingDetail — View a single dispensing transaction with all items
 *
 * GET /dispensing/:id
 */
export default function DispensingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/dispensing/${id}`)
      .then((res) => setRecord(res.data.dispensing || res.data.record || res.data))
      .catch(() => navigate('/dispensing'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <Spinner fullPage text="Loading dispensing record..." />;
  if (!record) return null;

  return (
    <PageHeader
      title="Dispensing Detail"
      subtitle={record.dispensingCode}
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Dispensing', href: '/dispensing' },
        { label: record.dispensingCode },
      ]}
      actions={
        <Button icon={PrinterIcon} variant="secondary" onClick={() => window.print()}>
          Print Receipt
        </Button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient & Transaction Info */}
        <div className="card p-6">
          <h3 className="font-semibold text-neutral-900 mb-3">Patient Information</h3>
          <dl className="space-y-2 text-sm">
            {[
              ['Patient Name', record.patientName],
              ['Patient ID', record.patientID || '—'],
              ['Phone', record.patientPhone || '—'],
              ['Prescribed By', record.prescribedBy || '—'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-neutral-500">{label}</dt>
                <dd className="font-medium text-neutral-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="card p-6">
          <h3 className="font-semibold text-neutral-900 mb-3">Transaction Details</h3>
          <dl className="space-y-2 text-sm">
            {[
              ['Dispensing Code', <span key="code" className="font-mono text-primary">{record.dispensingCode}</span>],
              ['Payment Method', record.paymentMethod],
              ['Dispensed By', record.dispensedBy?.fullName || '—'],
              ['Date', new Date(record.date || record.createdAt).toLocaleDateString('en-GB')],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-neutral-500">{label}</dt>
                <dd className="font-medium text-neutral-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="card p-6">
          <h3 className="font-semibold text-neutral-900 mb-3">Summary</h3>
          <div className="text-center py-4">
            <p className="text-sm text-neutral-500 mb-1">Total Amount</p>
            <p className="text-3xl font-bold text-primary">₦{record.totalAmount?.toLocaleString()}</p>
            <p className="text-xs text-neutral-400 mt-2">{record.items?.length || 0} drug(s) dispensed</p>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="card p-6 mt-6">
        <h3 className="font-semibold text-neutral-900 mb-4">Dispensed Items</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="table-header text-left">Drug Name</th>
                <th className="table-header text-right">Qty</th>
                <th className="table-header text-right">Unit Price</th>
                <th className="table-header text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {record.items?.map((item, i) => (
                <tr key={i} className="hover:bg-neutral-50">
                  <td className="px-4 py-3 font-medium">{item.drugName || item.drug?.name}</td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right">₦{item.unitPrice?.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-medium">₦{item.totalPrice?.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-neutral-300">
                <td colSpan={3} className="px-4 py-3 text-right font-semibold">Grand Total</td>
                <td className="px-4 py-3 text-right font-bold text-primary text-lg">₦{record.totalAmount?.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {record.notes && (
        <div className="card p-6 mt-6">
          <h3 className="font-semibold text-neutral-900 mb-2">Notes</h3>
          <p className="text-sm text-neutral-600">{record.notes}</p>
        </div>
      )}
    </PageHeader>
  );
}
