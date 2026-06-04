import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ClockIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import useAuth from '../../hooks/useAuth';
import PageWrapper from '../../components/layout/PageWrapper';
import api from '../../api';

const MOVEMENT_TYPES = ['All', 'Stock In', 'Adjustment', 'Damage Write-Off'];

const getMovementIcon = (type) => {
  switch (type) {
    case 'Stock In':
      return <ArrowUpTrayIcon className="w-4 h-4 text-accent" />;
    case 'Damage Write-Off':
      return <ArrowDownTrayIcon className="w-4 h-4 text-status-danger" />;
    case 'Adjustment':
      return <ArrowPathIcon className="w-4 h-4 text-warning" />;
    default:
      return <ClockIcon className="w-4 h-4 text-neutral-400" />;
  }
};

const getMovementBadge = (type) => {
  switch (type) {
    case 'Stock In':
      return 'bg-accent-light text-accent-dark border border-accent/20';
    case 'Damage Write-Off':
      return 'bg-red-50 text-status-danger border border-status-danger/20';
    case 'Adjustment':
      return 'bg-warning-light text-warning-dark border border-warning/20';
    default:
      return 'bg-neutral-100 text-neutral-600 border border-neutral/20';
  }
};

export default function StockOverview() {
  const { user } = useAuth();
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });

  useEffect(() => {
    fetchMovements();
  }, [page, typeFilter]);

  const fetchMovements = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (typeFilter !== 'All') params.movementType = typeFilter;
      const { data } = await api.get('/stock/history', { params });
      setMovements(data.movements || []);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, pages: 0 });
    } catch (err) {
      console.error('Failed to fetch stock history:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = movements.filter((m) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      m.drug?.name?.toLowerCase().includes(q) ||
      m.drug?.drugCode?.toLowerCase().includes(q) ||
      m.supplier?.name?.toLowerCase().includes(q) ||
      m.invoiceNumber?.toLowerCase().includes(q) ||
      m.performedBy?.fullName?.toLowerCase().includes(q)
    );
  });

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const formatQty = (qty) => Math.abs(qty);

  if (loading && movements.length === 0) {
    return (
      <PageWrapper title="Stock History" subtitle="Track all stock movements and transactions">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-neutral-200 rounded w-full mb-3" />
              <div className="h-4 bg-neutral-200 rounded w-3/4" />
            </div>
          ))}
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="Stock History"
      subtitle="Track all stock movements and transactions"
      headerAction={
        <div className="flex gap-2">
          <Link
            to="/stock/in"
            className="btn-primary text-sm flex items-center gap-2"
          >
            <ArrowUpTrayIcon className="w-4 h-4" />
            Stock In
          </Link>
          <Link
            to="/stock/adjust"
            className="btn-secondary text-sm flex items-center gap-2"
          >
            <ArrowPathIcon className="w-4 h-4" />
            Adjust
          </Link>
        </div>
      }
    >
      {/* ─── Summary Stats ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-primary">{pagination.total}</p>
          <p className="text-xs text-neutral-500 mt-1">Total Movements</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-accent">
            {movements.filter((m) => m.movementType === 'Stock In').length}
          </p>
          <p className="text-xs text-neutral-500 mt-1">Stock Ins (this page)</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-warning">
            {movements.filter((m) => m.movementType === 'Adjustment').length}
          </p>
          <p className="text-xs text-neutral-500 mt-1">Adjustments (this page)</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-status-danger">
            {movements.filter((m) => m.movementType === 'Damage Write-Off').length}
          </p>
          <p className="text-xs text-neutral-500 mt-1">Write-Offs (this page)</p>
        </div>
      </div>

      {/* ─── Search & Filter Bar ───────────────────────────────────────── */}
      <div className="card p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by drug name, code, supplier, or invoice..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <FunnelIcon className="w-4 h-4 text-neutral-400 hidden sm:block" />
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
              className="input-field w-auto min-w-[160px]"
            >
              {MOVEMENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ─── Stock Movements Table ─────────────────────────────────────── */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-5 py-3 text-left">Drug</th>
                <th className="px-5 py-3 text-center">Type</th>
                <th className="px-5 py-3 text-right">Quantity</th>
                <th className="px-5 py-3 text-right hidden sm:table-cell">Prev Stock</th>
                <th className="px-5 py-3 text-right hidden sm:table-cell">New Stock</th>
                <th className="px-5 py-3 text-left hidden md:table-cell">Supplier</th>
                <th className="px-5 py-3 text-left hidden lg:table-cell">Invoice</th>
                <th className="px-5 py-3 text-left hidden lg:table-cell">Performed By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.length > 0 ? (
                filtered.map((m) => (
                  <tr key={m._id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-5 py-3 text-neutral-500">{formatDate(m.date)}</td>
                    <td className="px-5 py-3">
                      <div>
                        <p className="font-medium text-neutral-800">{m.drug?.name || '—'}</p>
                        <p className="text-xs text-neutral-400">{m.drug?.drugCode || ''}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${getMovementBadge(m.movementType)}`}>
                        {getMovementIcon(m.movementType)}
                        {m.movementType}
                      </span>
                    </td>
                    <td className={`px-5 py-3 text-right font-semibold ${m.movementType === 'Stock In' ? 'text-accent' : 'text-status-danger'}`}>
                      {formatQty(m.quantity)}
                    </td>
                    <td className="px-5 py-3 text-right text-neutral-400 hidden sm:table-cell">{m.previousStock}</td>
                    <td className="px-5 py-3 text-right text-neutral-500 font-medium hidden sm:table-cell">{m.newStock}</td>
                    <td className="px-5 py-3 text-neutral-500 hidden md:table-cell">{m.supplier?.name || '—'}</td>
                    <td className="px-5 py-3 text-neutral-500 hidden lg:table-cell">{m.invoiceNumber || '—'}</td>
                    <td className="px-5 py-3 text-neutral-500 hidden lg:table-cell">{m.performedBy?.fullName || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <MagnifyingGlassIcon className="w-8 h-8 text-neutral-300" />
                      <p className="text-neutral-400 text-sm">No stock movements found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ─── Pagination ─────────────────────────────────────────────────── */}
        <div className="px-5 py-3 border-t border-neutral-100 bg-neutral-50 flex items-center justify-between text-xs text-neutral-400">
          <span>
            Showing {filtered.length} of {pagination.total} movements
            {pagination.pages > 1 && ` (page ${pagination.page} of ${pagination.pages})`}
          </span>
          {pagination.pages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg hover:bg-neutral-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                let pageNum;
                if (pagination.pages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= pagination.pages - 2) {
                  pageNum = pagination.pages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                      page === pageNum
                        ? 'bg-primary text-white'
                        : 'hover:bg-neutral-200 text-neutral-500'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page === pagination.pages}
                className="p-1.5 rounded-lg hover:bg-neutral-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
