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
 * SupplierManagement — CRUD for suppliers
 *
 * GET /suppliers, POST /suppliers, PUT /suppliers/:id, DELETE /suppliers/:id
 */
export default function SupplierManagement() {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', contactPerson: '', phone: '', email: '', address: '', notes: '' });

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/suppliers');
      setSuppliers(res.data.suppliers || res.data || []);
    } catch { setSuppliers([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSuppliers(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', contactPerson: '', phone: '', email: '', address: '', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (supplier) => {
    setEditing(supplier);
    setForm({ name: supplier.name || '', contactPerson: supplier.contactPerson || '', phone: supplier.phone || '', email: supplier.email || '', address: supplier.address || '', notes: supplier.notes || '' });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Name and phone are required');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/suppliers/${editing._id}`, form);
        toast.success('Supplier updated');
      } else {
        await api.post('/suppliers', form);
        toast.success('Supplier created');
      }
      setModalOpen(false);
      fetchSuppliers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save supplier');
    } finally { setSaving(false); }
  };

  const handleDeactivate = async (supplier) => {
    if (!window.confirm(`Deactivate ${supplier.name}?`)) return;
    try {
      await api.delete(`/suppliers/${supplier._id}`);
      toast.success('Supplier deactivated');
      fetchSuppliers();
    } catch { /* handled by interceptor */ }
  };

  return (
    <PageHeader
      title="Supplier Management"
      subtitle="Manage pharmaceutical suppliers"
      breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Suppliers' }]}
      actions={
        <button onClick={openCreate} className="btn-primary inline-flex items-center gap-2">
          <PlusIcon className="w-4 h-4" /> Add Supplier
        </button>
      }
    >
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : suppliers.length === 0 ? (
          <EmptyState title="No suppliers" description="Add your first supplier to get started." action={<button onClick={openCreate} className="btn-primary">Add Supplier</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="table-header text-left">Name</th>
                  <th className="table-header text-left">Contact Person</th>
                  <th className="table-header text-left">Phone</th>
                  <th className="table-header text-left">Email</th>
                  <th className="table-header text-center">Status</th>
                  <th className="table-header text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {suppliers.map((s) => (
                  <tr key={s._id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3 text-neutral-600">{s.contactPerson || '—'}</td>
                    <td className="px-4 py-3">{s.phone}</td>
                    <td className="px-4 py-3 text-neutral-600">{s.email || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${s.isActive !== false ? 'bg-accent-light text-accent-dark' : 'bg-neutral-100 text-neutral-500'}`}>
                        {s.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEdit(s)} className="p-1.5 text-neutral-400 hover:text-primary"><PencilIcon className="w-4 h-4" /></button>
                        {user?.role === 'admin' && (
                          <button onClick={() => handleDeactivate(s)} className="p-1.5 text-neutral-400 hover:text-status-danger"><TrashIcon className="w-4 h-4" /></button>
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'}
        footer={<Button loading={saving} onClick={handleSave}>{editing ? 'Save Changes' : 'Add Supplier'}</Button>}>
        <div className="space-y-3">
          {[['name', 'Supplier Name', 'text', true], ['contactPerson', 'Contact Person', 'text', false], ['phone', 'Phone', 'tel', true], ['email', 'Email', 'email', false], ['address', 'Address', 'text', false]].map(([key, label, type, req]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-neutral-700 mb-1">{label}{req && <span className="text-status-danger"> *</span>}</label>
              <input type={type} value={form[key]} onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))} required={req} className="input-field w-full" />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} rows={2} className="input-field w-full" />
          </div>
        </div>
      </Modal>
    </PageHeader>
  );
}
