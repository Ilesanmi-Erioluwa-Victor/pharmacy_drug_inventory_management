import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  CubeIcon,
  PencilIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';

/**
 * DrugList (Pharmacist View)
 * ──────────────────────────────────────────────────────────────────────────────
 * Displays the full drug inventory in a searchable, filterable, sortable table.
 *
 * Status badge colour logic (PRD §4):
 *   "In Stock"      → green  — quantityInStock > minimumStockLevel
 *   "Low Stock"     → amber  — quantityInStock > 0 AND ≤ minimumStockLevel
 *   "Out of Stock"  → red    — quantityInStock === 0
 *   "Expired"       → red    — expiryDate < today
 *   "Expiring Soon" → amber  — expiryDate within 30 days of today
 *
 * Defence note for students:
 *   The status badge is computed client-side from the raw stock data.
 *   This avoids an extra API call and mirrors how a real pharmacy
 *   dashboard would show real-time status derived from the current
 *   inventory snapshot.
 *
 * API contract:
 *   GET /drugs?search=&category=&status=&sortBy=&order=&page=&limit=10
 *   → { drugs: [...], totalPages: number }
 *
 *   GET /categories
 *   → { categories: [...] }
 */

// ─── Constants ───────────────────────────────────────────────────────────────

/** Colour mapping for each status label — maps to Badge variant prop */
const STATUS_CONFIG = {
  'In Stock':      { variant: 'success', rowBg: '' },
  'Low Stock':     { variant: 'warning', rowBg: 'bg-warning/5' },
  'Out of Stock':  { variant: 'danger',  rowBg: 'bg-red-50/40' },
  'Expired':       { variant: 'danger',  rowBg: 'bg-red-50/60' },
  'Expiring Soon': { variant: 'warning', rowBg: 'bg-warning/5' },
};

/**
 * Derive the display status for a drug record.
 * Priority order matters: Expired overrides everything, then Out of Stock,
 * then Low Stock / Expiring Soon, then In Stock.
 */
function computeStatus(drug) {
  const now = new Date();
  const expiry = drug.expiryDate ? new Date(drug.expiryDate) : null;

  // 1. Expired — highest severity, drug cannot be dispensed
  if (expiry && expiry < now) return 'Expired';

  // 2. Out of Stock — zero quantity
  if (drug.quantityInStock === 0) return 'Out of Stock';

  // 3. Low Stock — at or below the minimum threshold
  if (drug.quantityInStock <= (drug.minimumStockLevel || 10)) return 'Low Stock';

  // 4. Expiring Soon — within 30 days but not yet expired
  if (expiry) {
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    if (expiry <= thirtyDays) return 'Expiring Soon';
  }

  // 5. In Stock — all clear
  return 'In Stock';
}

export default function DrugList() {
  const { user } = useAuth();

  // ─── Table state ─────────────────────────────────────────────────────────
  const [drugs, setDrugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // ─── Filter / search state ───────────────────────────────────────────────
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [order, setOrder] = useState('asc');

  // ─── Dropdown data ───────────────────────────────────────────────────────
  const [categories, setCategories] = useState([]);

  // ─── Fetch drug list ─────────────────────────────────────────────────────
  const fetchDrugs = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10, sortBy, order };
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/drugs', { params });
      setDrugs(res.data.drugs || []);
      setTotalPages(res.data.totalPages || 1);
    } catch {
      // API error — show empty state rather than crashing
      setDrugs([]);
    } finally {
      setLoading(false);
    }
  };

  // ─── Fetch categories for the filter dropdown ────────────────────────────
  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.categories || []);
    } catch {
      // Non-critical — filter dropdown stays empty
    }
  };

  // Initial load
  useEffect(() => {
    fetchCategories();
  }, []);

  // Re-fetch when filters or pagination change
  useEffect(() => {
    fetchDrugs();
  }, [page, categoryFilter, statusFilter, sortBy, order]);

  // ─── Event handlers ──────────────────────────────────────────────────────

  /** Reset to page 1 when search or filter changes */
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDrugs();
  };

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <PageHeader
      title="Drug Inventory"
      subtitle="Browse and manage all pharmaceutical products"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Drug Inventory' },
      ]}
      actions={
        (user?.role === 'admin' || user?.role === 'pharmacist') && (
          <Link
            to="/drugs/new"
            className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            Add Drug
          </Link>
        )
      }
    >
      {/* ─── Search & Filter Bar ────────────────────────────────────────────── */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 mb-6">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-3">
          {/* Search input */}
          <div className="flex-1 min-w-[200px] relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by name, code, or batch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg text-sm
                         focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="border border-neutral-300 rounded-lg px-3 py-2 text-sm
                       focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>{cat.name}</option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="border border-neutral-300 rounded-lg px-3 py-2 text-sm
                       focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          >
            <option value="">All Status</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
            <option value="expired">Expired</option>
            <option value="expiring-soon">Expiring Soon</option>
          </select>

          {/* Sort */}
          <select
            value={`${sortBy}-${order}`}
            onChange={(e) => {
              const [s, o] = e.target.value.split('-');
              setSortBy(s);
              setOrder(o);
            }}
            className="border border-neutral-300 rounded-lg px-3 py-2 text-sm
                       focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          >
            <option value="name-asc">Name A → Z</option>
            <option value="name-desc">Name Z → A</option>
            <option value="quantityInStock-asc">Stock: Low → High</option>
            <option value="quantityInStock-desc">Stock: High → Low</option>
            <option value="expiryDate-asc">Expiry: Soonest</option>
            <option value="unitPrice-asc">Price: Low → High</option>
          </select>
        </form>
      </div>

      {/* ─── Drug Table ──────────────────────────────────────────────────────── */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {loading ? (
          <Spinner />
        ) : drugs.length === 0 ? (
          <EmptyState
            icon={CubeIcon}
            title="No drugs found"
            description="Try adjusting your search terms or filters."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  {/* PRD: Table header rows use primary.pale (#E8F0FB) */}
                  <tr className="bg-primary-pale border-b border-neutral-200">
                    <th className="px-4 py-3 text-left font-semibold text-primary-dark">Drug Code</th>
                    <th className="px-4 py-3 text-left font-semibold text-primary-dark">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-primary-dark hidden md:table-cell">Category</th>
                    <th className="px-4 py-3 text-left font-semibold text-primary-dark hidden lg:table-cell">Dosage Form</th>
                    <th className="px-4 py-3 text-right font-semibold text-primary-dark">Qty in Stock</th>
                    <th className="px-4 py-3 text-right font-semibold text-primary-dark hidden sm:table-cell">Min Level</th>
                    <th className="px-4 py-3 text-left font-semibold text-primary-dark hidden lg:table-cell">Expiry Date</th>
                    <th className="px-4 py-3 text-right font-semibold text-primary-dark hidden sm:table-cell">Unit Price</th>
                    <th className="px-4 py-3 text-center font-semibold text-primary-dark">Status</th>
                    <th className="px-4 py-3 text-center font-semibold text-primary-dark">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {drugs.map((drug) => {
                    const status = computeStatus(drug);
                    const config = STATUS_CONFIG[status];

                    return (
                      <tr
                        key={drug._id}
                        className={`hover:bg-neutral-50 transition-colors ${config.rowBg}`}
                      >
                        {/* Drug Code — monospace for easy scanning */}
                        <td className="px-4 py-3 font-mono font-medium text-primary">
                          {drug.drugCode}
                        </td>

                        {/* Drug Name + strength subtitle */}
                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-800">{drug.name}</p>
                          {drug.strength && (
                            <p className="text-xs text-neutral-400 mt-0.5">
                              {drug.strength}
                            </p>
                          )}
                        </td>

                        {/* Category */}
                        <td className="px-4 py-3 text-neutral-600 hidden md:table-cell">
                          {drug.category?.name || '—'}
                        </td>

                        {/* Dosage Form */}
                        <td className="px-4 py-3 text-neutral-600 hidden lg:table-cell">
                          {drug.dosageForm || '—'}
                        </td>

                        {/* Quantity in Stock — colour-coded */}
                        <td className={`px-4 py-3 text-right font-semibold ${
                          drug.quantityInStock === 0
                            ? 'text-status-danger'
                            : drug.quantityInStock <= (drug.minimumStockLevel || 10)
                            ? 'text-warning-dark'
                            : 'text-accent'
                        }`}>
                          {drug.quantityInStock}
                        </td>

                        {/* Minimum Stock Level */}
                        <td className="px-4 py-3 text-right text-neutral-400 hidden sm:table-cell">
                          {drug.minimumStockLevel || 10}
                        </td>

                        {/* Expiry Date — red if past, amber if within 30 days */}
                        <td className={`px-4 py-3 hidden lg:table-cell ${
                          drug.expiryDate && new Date(drug.expiryDate) < new Date()
                            ? 'text-status-danger font-medium'
                            : drug.expiryDate && new Date(drug.expiryDate) <= new Date(Date.now() + 30 * 86400000)
                            ? 'text-warning-dark font-medium'
                            : 'text-neutral-500'
                        }`}>
                          {drug.expiryDate
                            ? new Date(drug.expiryDate).toLocaleDateString('en-GB')
                            : '—'}
                        </td>

                        {/* Unit Price — NGN formatted */}
                        <td className="px-4 py-3 text-right text-neutral-600 hidden sm:table-cell">
                          {drug.unitPrice != null
                            ? `₦${Number(drug.unitPrice).toLocaleString()}`
                            : '—'}
                        </td>

                        {/* Status Badge */}
                        <td className="px-4 py-3 text-center">
                          <Badge variant={config.variant}>{status}</Badge>
                        </td>

                        {/* Row Actions — View + Edit (pharmacist can edit) */}
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <Link
                              to={`/drugs/${drug._id}`}
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-primary hover:bg-primary-pale transition-colors"
                              title="View drug details"
                            >
                              <EyeIcon className="w-4 h-4" />
                            </Link>
                            {(user?.role === 'admin' || user?.role === 'pharmacist') && (
                              <Link
                                to={`/drugs/${drug._id}/edit`}
                                className="p-1.5 rounded-lg text-neutral-400 hover:text-warning-dark hover:bg-warning-light transition-colors"
                                title="Edit drug"
                              >
                                <PencilIcon className="w-4 h-4" />
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination — 10 items per page as per PRD */}
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </PageHeader>
  );
}
