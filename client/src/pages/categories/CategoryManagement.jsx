import { useState, useEffect } from 'react';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';

/**
 * CategoryManagement — CRUD for drug categories (Admin only)
 *
 * GET /categories, POST /categories, PUT /categories/:id, DELETE /categories/:id
 * Defence note: Categories cannot be deleted if drugs are assigned to them.
 */
export default function CategoryManagement() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.categories || res.data || []);
    } catch { setCategories([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCategories(); }, []);

  const openCreate = () => { setEditing(null); setForm({ name: '', description: '' }); setModalOpen(true); };
  const openEdit = (cat) => { setEditing(cat); setForm({ name: cat.name || '', description: cat.description || '' }); setModalOpen(true); };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Category name is required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/categories/${editing._id}`, form);
        toast.success('Category updated');
      } else {
        await api.post('/categories', form);
        toast.success('Category created');
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category');
    } finally { setSaving(false); }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/categories/${cat._id}`);
      toast.success('Category deleted');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete — drugs may be assigned to this category');
    }
  };

  return (
    <PageHeader
      title="Category Management"
      subtitle="Organize drugs into categories"
      breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Categories' }]}
      actions={
        <button onClick={openCreate} className="btn-primary inline-flex items-center gap-2">
          <PlusIcon className="w-4 h-4" /> Add Category
        </button>
      }
    >
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : categories.length === 0 ? (
          <EmptyState title="No categories" description="Create your first drug category." action={<button onClick={openCreate} className="btn-primary">Add Category</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="table-header text-left">Name</th>
                  <th className="table-header text-left">Description</th>
                  <th className="table-header text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {categories.map((cat) => (
                  <tr key={cat._id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3 font-medium">{cat.name}</td>
                    <td className="px-4 py-3 text-neutral-600">{cat.description || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEdit(cat)} className="p-1.5 text-neutral-400 hover:text-primary"><PencilIcon className="w-4 h-4" /></button>
                        {user?.role === 'admin' && (
                          <button onClick={() => handleDelete(cat)} className="p-1.5 text-neutral-400 hover:text-status-danger"><TrashIcon className="w-4 h-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}
        footer={<Button loading={saving} onClick={handleSave}>{editing ? 'Save Changes' : 'Add Category'}</Button>}>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Name <span className="text-status-danger">*</span></label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required className="input-field w-full" placeholder="e.g. Antibiotics" />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} rows={2} className="input-field w-full" placeholder="Brief description..." />
          </div>
        </div>
      </Modal>
    </PageHeader>
  );
}
