import { useState, useEffect } from 'react';
import { ClockIcon } from '@heroicons/react/24/outline';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';

/**
 * ExpiryAlerts — Display drugs grouped by expiry status
 *
 * GET /drugs/expired and GET /drugs/expiring
 * Defence note: Expiry alerts are critical for patient safety. Expired drugs
 * must never be dispensed. The tabs allow pharmacists to prioritise by urgency.
 */
export default function ExpiryAlerts() {
  const [activeTab, setActiveTab] = useState('expired');
  const [drugs, setDrugs] = useState([]);
  const [loading, setLoading] = useState(true);

  const tabs = [
    { key: 'expired', label: 'Expired', variant: 'danger' },
    { key: '30', label: '30 Days', variant: 'warning' },
    { key: '60', label: '60 Days', variant: 'warning' },
    { key: '90', label: '90 Days', variant: 'info' },
  ];

  useEffect(() => {
    setLoading(true);
    const endpoint = activeTab === 'expired' ? '/drugs/expired' : `/drugs/expiring?days=${activeTab}`;
    api.get(endpoint)
      .then((res) => setDrugs(res.data.drugs || res.data || []))
      .catch(() => setDrugs([]))
      .finally(() => setLoading(false));
  }, [activeTab]);

  const getDaysUntilExpiry = (expiryDate) => {
    const now = new Date();
    const exp = new Date(expiryDate);
    return Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  };

  return (
    <PageHeader
      title="Expiry Alerts"
      subtitle="Drugs that are expired or expiring soon"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Expiry Alerts' },
      ]}
    >
      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-primary text-white'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : drugs.length === 0 ? (
          <EmptyState
            icon={ClockIcon}
            title={`No ${activeTab === 'expired' ? 'expired' : 'expiring'} drugs`}
            description="No drugs match this expiry criteria."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="table-header text-left">Drug Code</th>
                  <th className="table-header text-left">Name</th>
                  <th className="table-header text-left">Batch No.</th>
                  <th className="table-header text-right">Qty in Stock</th>
                  <th className="table-header text-left">Expiry Date</th>
                  <th className="table-header text-right">Days Until Expiry</th>
                  <th className="table-header text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {drugs.map((drug) => {
                  const days = getDaysUntilExpiry(drug.expiryDate);
                  return (
                    <tr key={drug._id} className={`hover:bg-neutral-50 ${days <= 0 ? 'bg-red-50/50' : 'bg-warning/5'}`}>
                      <td className="px-4 py-3 font-mono text-primary">{drug.drugCode}</td>
                      <td className="px-4 py-3 font-medium">{drug.name}</td>
                      <td className="px-4 py-3 text-neutral-600 font-mono">{drug.batchNumber || '—'}</td>
                      <td className="px-4 py-3 text-right font-medium">{drug.quantityInStock}</td>
                      <td className="px-4 py-3 text-neutral-600">{new Date(drug.expiryDate).toLocaleDateString('en-GB')}</td>
                      <td className={`px-4 py-3 text-right font-medium ${days <= 0 ? 'text-status-danger' : 'text-warning-dark'}`}>
                        {days <= 0 ? 'Expired' : `${days} days`}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={days <= 0 ? 'danger' : 'warning'}>
                          {days <= 0 ? 'Expired' : 'Expiring Soon'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageHeader>
  );
}
