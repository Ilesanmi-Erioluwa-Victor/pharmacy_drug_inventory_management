import { useState, useEffect } from 'react';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';

/**
 * UserManagement — Admin-only user CRUD
 *
 * GET /users, POST /users, PUT /users/:id, DELETE /users/:id
 * Defence note: Users are soft-deactivated, never hard-deleted.
 */
export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', role: 'pharmacist', phone: '', password: '' });

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users', { params: { page, limit: 10 } });
      setUsers(res.data.users || res.data || []);
      setTotalPages(res.data.totalPages || 1);
    } catch { setUsers([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, [page]);

  const openCreate = () => { setEditing(null); setForm({ fullName: '', email: '', role: 'pharmacist', phone: '', password: '' }); setModalOpen(true); };
  const openEdit = (u) => { setEditing(u); setForm({ fullName: u.fullName || '', email: u.email || '', role: u.role || 'pharmacist', phone: u.phone || '', password: '' }); setModalOpen(true); };

  const handleSave = async () => {
    if (!form.fullName.trim() || !form.email.trim()) { toast.error('Name and email are required'); return; }
    if (!editing && !form.password) { toast.error('Password is required for new users'); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/users/${editing._id}`, form);
        toast.success('User updated');
      } else {
        await api.post('/users', form);
        toast.success('User created');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save user');
    } finally { setSaving(false); }
  };

  const handleToggle = async (u) => {
    try {
      await api.put(`/users/${u._id}`, { isActive: !u.isActive });
      toast.success(`User ${u.isActive ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch { /* handled by interceptor */ }
  };

  return (
    <PageHeader
      title="User Management"
      subtitle="Manage system users and roles"
      breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Users' }]}
      actions={<button onClick={openCreate} className="btn-primary inline-flex items-center gap-2"><PlusIcon className="w-4 h-4" /> Add User</button>}
    >
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : users.length === 0 ? (
          <EmptyState title="No users" description="Create your first user account." action={<button onClick={openCreate} className="btn-primary">Add User</button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <th className="table-header text-left">Name</th>
                    <th className="table-header text-left">Role</th>
                    <th className="table-header text-left">Email</th>
                    <th className="table-header text-left">Phone</th>
                    <th className="table-header text-center">Status</th>
                    <th className="table-header text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 font-medium">{u.fullName}</td>
                      <td className="px-4 py-3">
                        <Badge variant={u.role === 'admin' ? 'info' : u.role === 'pharmacist' ? 'success' : 'warning'}>{u.role}</Badge>
                      </td>
                      <td className="px-4 py-3 text-neutral-600">{u.email}</td>
                      <td className="px-4 py-3 text-neutral-600">{u.phone || '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${u.isActive !== false ? 'bg-accent-light text-accent-dark' : 'bg-neutral-100 text-neutral-500'}`}>
                          {u.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openEdit(u)} className="p-1.5 text-neutral-400 hover:text-primary"><PencilIcon className="w-4 h-4" /></button>
                          <button onClick={() => handleToggle(u)} className="p-1.5 text-neutral-400 hover:text-status-danger"><TrashIcon className="w-4 h-4" /></button>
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User' : 'Add User'}
        footer={<Button loading={saving} onClick={handleSave}>{editing ? 'Save Changes' : 'Create User'}</Button>}>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Full Name <span className="text-status-danger">*</span></label>
            <input value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} required className="input-field w-full" />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Email <span className="text-status-danger">*</span></label>
            <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required className="input-field w-full" />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Role <span className="text-status-danger">*</span></label>
            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} className="input-field w-full">
              <option value="pharmacist">Pharmacist</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="input-field w-full" />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">{editing ? 'New Password (leave blank to keep)' : 'Password'}{!editing && <span className="text-status-danger"> *</span>}</label>
            <input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required={!editing} className="input-field w-full" />
          </div>
        </div>
      </Modal>
    </PageHeader>
  );
}
