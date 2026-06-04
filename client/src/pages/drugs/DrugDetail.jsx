import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  PencilIcon,
  ArrowUpTrayIcon,
  ClockIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

/**
 * DrugDetail — View full drug information, stock movements, and dispensing history
 *
 * GET /drugs/:id (returns drug with populated movements and dispensingHistory)
 */
export default function DrugDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [drug, setDrug] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/drugs/${id}`)
      .then((res) => setDrug(res.data.drug || res.data))
      .catch(() => navigate('/drugs'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <Spinner fullPage text="Loading drug details..." />;
  if (!drug) return null;

  const now = new Date();
  const expiry = new Date(drug.expiryDate);
  const daysToExpiry = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));

  const getStatusBadge = () => {
    if (drug.quantityInStock === 0) return <Badge variant="danger">Out of Stock</Badge>;
    if (expiry < now) return <Badge variant="danger">Expired</Badge>;
    if (daysToExpiry <= 90) return <Badge variant="warning">Expiring Soon ({daysToExpiry} days)</Badge>;
    if (drug.quantityInStock <= drug.minimumStockLevel) return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">In Stock</Badge>;
  };

  const stockValue = drug.quantityInStock * drug.sellingPrice;
  const profitMargin = drug.sellingPrice > 0
    ? (((drug.sellingPrice - drug.costPrice) / drug.sellingPrice) * 100).toFixed(1)
    : 0;

  return (
    <PageHeader
      title={drug.name}
      subtitle={`${drug.dosageForm} - ${drug.strength || 'N/A'} | ${drug.drugCode}`}
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Drug Inventory', href: '/drugs' },
        { label: drug.name },
      ]}
      actions={
        (user?.role === 'admin' || user?.role === 'pharmacist') && (
          <div className="flex gap-2">
            <Link to={`/drugs/${id}/edit`} className="btn-secondary inline-flex items-center gap-2">
              <PencilIcon className="w-4 h-4" />
              Edit
            </Link>
            <Link to="/stock/in" className="btn-primary inline-flex items-center gap-2">
              <ArrowUpTrayIcon className="w-4 h-4" />
              Stock In
            </Link>
          </div>
        )
      }
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-sm text-neutral-500">Current Stock</p>
          <p className="text-2xl font-bold text-neutral-900">{drug.quantityInStock}</p>
          <p className="text-xs text-neutral-400">{drug.unit}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-neutral-500">Stock Value</p>
          <p className="text-2xl font-bold text-primary">₦{stockValue.toLocaleString()}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-neutral-500">Selling Price</p>
          <p className="text-2xl font-bold text-neutral-900">₦{drug.sellingPrice?.toLocaleString()}</p>
          <p className="text-xs text-neutral-400">Cost: ₦{drug.costPrice?.toLocaleString()}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-neutral-500">Status</p>
          <div className="mt-1">{getStatusBadge()}</div>
          {daysToExpiry > 0 && (
            <p className="text-xs text-neutral-400 mt-1">{daysToExpiry} days to expiry</p>
          )}
        </div>
      </div>

      {/* Drug Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Drug Information</h3>
          <dl className="space-y-3">
            {[
              ['Drug Code', drug.drugCode],
              ['Generic Name', drug.genericName || '—'],
              ['Category', drug.category?.name || '—'],
              ['Batch Number', drug.batchNumber],
              ['Manufacturer', drug.manufacturer || '—'],
              ['Supplier', drug.supplier?.name || '—'],
              ['Storage Location', drug.location || '—'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-sm text-neutral-500">{label}</dt>
                <dd className="text-sm font-medium text-neutral-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Pricing & Stock</h3>
          <dl className="space-y-3">
            {[
              ['Cost Price', `₦${drug.costPrice?.toLocaleString()}`],
              ['Selling Price', `₦${drug.sellingPrice?.toLocaleString()}`],
              ['Profit Margin', `${profitMargin}%`],
              ['Reorder Level', drug.minimumStockLevel],
              ['Expiry Date', new Date(drug.expiryDate).toLocaleDateString('en-GB')],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-sm text-neutral-500">{label}</dt>
                <dd className="text-sm font-medium text-neutral-900">{value}</dd>
              </div>
            ))}
          </dl>
          {drug.description && (
            <div className="mt-4 pt-4 border-t border-neutral-200">
              <p className="text-sm text-neutral-500 mb-1">Description</p>
              <p className="text-sm text-neutral-700">{drug.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Stock Movements */}
      {drug.movements?.length > 0 && (
        <div className="card p-6 mb-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4 flex items-center gap-2">
            <ClockIcon className="w-5 h-5" />
            Recent Stock Movements
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200">
                  <th className="table-header text-left">Date</th>
                  <th className="table-header text-left">Type</th>
                  <th className="table-header text-right">Quantity</th>
                  <th className="table-header text-left">Reference</th>
                  <th className="table-header text-left">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {drug.movements.slice(0, 10).map((m) => (
                  <tr key={m._id}>
                    <td className="px-3 py-2">{new Date(m.createdAt).toLocaleDateString('en-GB')}</td>
                    <td className="px-3 py-2">
                      <Badge variant={m.type === 'in' ? 'success' : m.type === 'adjustment' ? 'warning' : 'danger'}>
                        {m.type.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{m.quantity}</td>
                    <td className="px-3 py-2 font-mono text-xs">{m.referenceNumber || '—'}</td>
                    <td className="px-3 py-2 text-neutral-500">{m.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dispensing History */}
      {drug.dispensingHistory?.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4 flex items-center gap-2">
            <ClipboardDocumentListIcon className="w-5 h-5" />
            Dispensing History
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200">
                  <th className="table-header text-left">Date</th>
                  <th className="table-header text-left">Dispensing Code</th>
                  <th className="table-header text-left">Patient</th>
                  <th className="table-header text-right">Qty Dispensed</th>
                  <th className="table-header text-left">Dispensed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {drug.dispensingHistory.slice(0, 10).map((d) => (
                  <tr key={d._id}>
                    <td className="px-3 py-2">{new Date(d.createdAt).toLocaleDateString('en-GB')}</td>
                    <td className="px-3 py-2 font-mono text-primary">{d.dispensingCode}</td>
                    <td className="px-3 py-2">{d.patientName}</td>
                    <td className="px-3 py-2 text-right font-mono">{d.quantityDispensed}</td>
                    <td className="px-3 py-2">{d.dispensedBy?.name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PageHeader>
  );
}
