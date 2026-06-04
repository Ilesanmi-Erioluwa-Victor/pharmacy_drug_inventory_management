import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';

/**
 * LowStockAlerts — Display all drugs below their minimum stock level
 *
 * GET /drugs/low-stock
 * Defence note: Alerts are computed server-side by comparing quantityInStock
 * against minimumStockLevel for each drug.
 */
export default function LowStockAlerts() {
  const [drugs, setDrugs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/drugs/low-stock')
      .then((res) => setDrugs(res.data.drugs || res.data || []))
      .catch(() => setDrugs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageHeader
      title="Low Stock Alerts"
      subtitle="Drugs that need restocking"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Low Stock Alerts' },
      ]}
    >
      {/* Alert Banner */}
      {drugs.length > 0 && (
        <div className="flex items-center gap-3 bg-warning-light border border-warning/20 rounded-xl px-5 py-3 mb-6">
          <ExclamationTriangleIcon className="w-5 h-5 text-warning flex-shrink-0" />
          <p className="text-sm font-medium text-warning-dark">
            {drugs.length} drug(s) are below their minimum stock level and need restocking.
          </p>
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : drugs.length === 0 ? (
          <EmptyState
            icon={ExclamationTriangleIcon}
            title="No low stock alerts"
            description="All drugs are adequately stocked."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="table-header text-left">Drug Code</th>
                  <th className="table-header text-left">Name</th>
                  <th className="table-header text-left">Category</th>
                  <th className="table-header text-right">Current Qty</th>
                  <th className="table-header text-right">Min Level</th>
                  <th className="table-header text-right">Shortage</th>
                  <th className="table-header text-left">Supplier</th>
                  <th className="table-header text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {drugs.map((drug) => (
                  <tr key={drug._id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3 font-mono text-primary">{drug.drugCode}</td>
                    <td className="px-4 py-3 font-medium">{drug.name}</td>
                    <td className="px-4 py-3 text-neutral-600">{drug.category?.name || '—'}</td>
                    <td className="px-4 py-3 text-right text-status-danger font-semibold">{drug.quantityInStock}</td>
                    <td className="px-4 py-3 text-right">{drug.minimumStockLevel}</td>
                    <td className="px-4 py-3 text-right text-status-danger font-medium">
                      {drug.minimumStockLevel - drug.quantityInStock}
                    </td>
                    <td className="px-4 py-3 text-neutral-500">{drug.supplier?.name || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <Link to="/stock/in" className="text-xs text-primary hover:text-primary-light font-medium">
                        Restock
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageHeader>
  );
}
