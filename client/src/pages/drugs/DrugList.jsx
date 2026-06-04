import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  CubeIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';

/**
 * DrugList — Display all drugs with search, filter, sort, and pagination
 *
 * GET /drugs?search=&category=&status=&sortBy=&order=&page=&limit=
 */
export default function DrugList() {
  const { user } = useAuth();
  const [drugs, setDrugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);
  const [deleteModal, setDeleteModal] = useState({ open: false, drug: null });
  const [deleting, setDeleting] = useState(false);

  const fetchDrugs = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10, sortBy, order };
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/drugs', { params });
      setDrugs(res.data.drugs || res.data);
      setTotalPages(res.data.totalPages || 1);
    } catch {
      setDrugs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.categories || res.data);
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchCategories(); }, []);
  useEffect(() => { fetchDrugs(); }, [page, categoryFilter, statusFilter, sortBy, order]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDrugs();
  };

  const handleDelete = async () => {
    if (!deleteModal.drug) return;
    setDeleting(true);
    try {
      await api.delete(`/drugs/${deleteModal.drug._id}`);
      setDeleteModal({ open: false, drug: null });
      fetchDrugs();
    } catch { /* handled by interceptor */ }
    setDeleting(false);
  };

  const getStatusBadge = (drug) => {
    const now = new Date();
    const expiry = new Date(drug.expiryDate);
    if (drug.quantityInStock === 0) return <Badge variant="danger">Out of Stock</Badge>;
    if (expiry < now) return <Badge variant="danger">Expired</Badge>;
    const daysToExpiry = (expiry - now) / (1000 * 60 * 60 * 24);
    if (daysToExpiry <= 90) return <Badge variant="warning">Expiring Soon</Badge>;
    if (drug.quantityInStock <= drug.minimumStockLevel) return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">In Stock</Badge>;
  };

  return (
    <PageHeader
      title="Drug Inventory"
      subtitle="Manage all pharmaceutical products"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Drug Inventory' },
      ]}
      actions={
        (user?.role === 'admin' || user?.role === 'pharmacist') && (
          <Link to="/drugs/new" className="btn-primary inline-flex items-center gap-2">
            <PlusIcon className="w-4 h-4" />
            Add Drug
          </Link>
        )
      }
    >
      {/* Search and Filter Bar */}
      <div className="card p-4 mb-6">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by name, batch, manufacturer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field pl-10 w-full"
              />
            </div>
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="input-field"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>{cat.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="input-field"
          >
            <option value="">All Status</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
            <option value="expired">Expired</option>
            <option value="expiring-soon">Expiring Soon</option>
          </select>
          <select
            value={`${sortBy}-${order}`}
            onChange={(e) => {
              const [s, o] = e.target.value.split('-');
              setSortBy(s);
              setOrder(o);
            }}
            className="input-field"
          >
            <option value="name-asc">Name A-Z</option>
            <option value="name-desc">Name Z-A</option>
            <option value="currentStock-asc">Stock: Low-High</option>
            <option value="currentStock-desc">Stock: High-Low</option>
            <option value="expiryDate-asc">Expiry: Soonest</option>
            <option value="sellingPrice-asc">Price: Low-High</option>
          </select>
        </form>
      </div>

      {/* Drug Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : drugs.length === 0 ? (
          <EmptyState
            icon={CubeIcon}
            title="No drugs found"
            description="Try adjusting your search or filters"
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <th className="table-header text-left">Drug Code</th>
                    <th className="table-header text-left">Name</th>
                    <th className="table-header text-left">Category</th>
                    <th className="table-header text-left">Batch No.</th>
                    <th className="table-header text-right">Stock</th>
                    <th className="table-header text-right">Selling Price</th>
                    <th className="table-header text-left">Expiry Date</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {drugs.map((drug) => (
                    <tr key={drug._id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 text-sm font-mono text-primary">{drug.drugCode}</td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-neutral-900">{drug.name}</div>
                        <div className="text-xs text-neutral-500">{drug.dosageForm} - {drug.strength}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600">{drug.category?.name || '—'}</td>
                      <td className="px-4 py-3 text-sm text-neutral-600 font-mono">{drug.batchNumber}</td>
                      <td className="px-4 py-3 text-sm text-right font-medium">{drug.quantityInStock}</td>
                      <td className="px-4 py-3 text-sm text-right">₦{drug.sellingPrice?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-neutral-600">
                        {new Date(drug.expiryDate).toLocaleDateString('en-GB')}
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(drug)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            to={`/drugs/${drug._id}`}
                            className="p-1.5 text-neutral-400 hover:text-primary transition-colors"
                          >
                            <EyeIcon className="w-4 h-4" />
                          </Link>
                          {(user?.role === 'admin' || user?.role === 'pharmacist') && (
                            <>
                              <Link
                                to={`/drugs/${drug._id}/edit`}
                                className="p-1.5 text-neutral-400 hover:text-status-warning transition-colors"
                              >
                                <PencilIcon className="w-4 h-4" />
                              </Link>
                              {user?.role === 'admin' && (
                                <button
                                  onClick={() => setDeleteModal({ open: true, drug })}
                                  className="p-1.5 text-neutral-400 hover:text-status-danger transition-colors"
                                >
                                  <TrashIcon className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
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

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, drug: null })}
        title="Deactivate Drug"
        footer={
          <Button variant="danger" loading={deleting} onClick={handleDelete}>
            Deactivate
          </Button>
        }
      >
        <p className="text-neutral-600">
          Are you sure you want to deactivate <strong>{deleteModal.drug?.name}</strong>?
          This drug will no longer appear in active listings.
        </p>
      </Modal>
    </PageHeader>
  );
}
