import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardDocumentListIcon, EyeIcon } from '@heroicons/react/24/outline';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';

/**
 * DispensingHistory — List all dispensing records with search and pagination
 *
 * GET /dispensing?search=&page=&limit=
 */
export default function DispensingHistory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (search) params.search = search;
      const res = await api.get('/dispensing', { params });
      setRecords(res.data.dispensings || res.data.records || []);
      setTotalPages(res.data.totalPages || 1);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRecords(); }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRecords();
  };

  return (
    <PageHeader
      title="Dispensing History"
      subtitle="View all dispensing transactions"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Dispensing History' },
      ]}
      actions={
        <Link to="/dispensing/new" className="btn-primary inline-flex items-center gap-2">
          New Dispensing
        </Link>
      }
    >
      {/* Search */}
      <div className="card p-4 mb-6">
        <form onSubmit={handleSearch} className="flex gap-3">
          <input
            type="text"
            placeholder="Search by patient, code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field flex-1"
          />
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : records.length === 0 ? (
          <EmptyState icon={ClipboardDocumentListIcon} title="No dispensing records" description="No transactions have been recorded yet." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <th className="table-header text-left">Code</th>
                    <th className="table-header text-left">Patient</th>
                    <th className="table-header text-center">Items</th>
                    <th className="table-header text-right">Total</th>
                    <th className="table-header text-left">Payment</th>
                    <th className="table-header text-left">Dispensed By</th>
                    <th className="table-header text-left">Date</th>
                    <th className="table-header text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {records.map((rec) => (
                    <tr key={rec._id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 font-mono text-primary">{rec.dispensingCode}</td>
                      <td className="px-4 py-3">{rec.patientName}</td>
                      <td className="px-4 py-3 text-center">{rec.items?.length || 0}</td>
                      <td className="px-4 py-3 text-right font-medium">₦{rec.totalAmount?.toLocaleString()}</td>
                      <td className="px-4 py-3">{rec.paymentMethod}</td>
                      <td className="px-4 py-3 text-neutral-500">{rec.dispensedBy?.fullName || '—'}</td>
                      <td className="px-4 py-3 text-neutral-500">{new Date(rec.date || rec.createdAt).toLocaleDateString('en-GB')}</td>
                      <td className="px-4 py-3 text-center">
                        <Link to={`/dispensing/${rec._id}`} className="p-1.5 text-neutral-400 hover:text-primary transition-colors">
                          <EyeIcon className="w-4 h-4 inline" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </PageHeader>
  );
}
