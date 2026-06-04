import { useState, useEffect } from 'react';
import { UserCircleIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

/**
 * Profile — View and edit own profile, change password
 *
 * GET /auth/me, PUT /users/:id
 * Defence note: Users can only edit their own profile. Password changes
 * require the current password for verification.
 */
export default function Profile() {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => {
        const u = res.data.user || res.data;
        setForm({ fullName: u.fullName || '', phone: u.phone || '' });
      })
      .catch(() => {
        if (user) setForm({ fullName: user.fullName || '', phone: user.phone || '' });
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleProfileSave = async () => {
    if (!form.fullName.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const res = await api.put(`/users/${user._id}`, form);
      const updated = res.data.user || { ...user, ...form };
      updateUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally { setSaving(false); }
  };

  const handlePasswordChange = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      toast.error('All password fields are required');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    setChangingPassword(true);
    try {
      await api.put(`/users/${user._id}`, {
        currentPassword: passwordForm.currentPassword,
        password: passwordForm.newPassword,
      });
      toast.success('Password changed successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setChangingPassword(false); }
  };

  if (loading) return <Spinner fullPage text="Loading profile..." />;

  return (
    <PageHeader
      title="My Profile"
      subtitle="Manage your account settings"
      breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Profile' }]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="card p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-primary-pale flex items-center justify-center mx-auto mb-4">
            <UserCircleIcon className="w-12 h-12 text-primary" />
          </div>
          <h3 className="font-semibold text-neutral-900">{user?.fullName}</h3>
          <p className="text-sm text-neutral-500">{user?.email}</p>
          <span className="inline-flex mt-2 px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">{user?.role}</span>
        </div>

        {/* Edit Profile Form */}
        <div className="card p-6">
          <h3 className="font-semibold text-neutral-900 mb-4">Edit Profile</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Full Name</label>
              <input value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} className="input-field w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Email</label>
              <input value={user?.email || ''} disabled className="input-field w-full bg-neutral-50 text-neutral-400" />
              <p className="text-xs text-neutral-400 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="input-field w-full" placeholder="Phone number" />
            </div>
            <Button loading={saving} onClick={handleProfileSave}>Save Changes</Button>
          </div>
        </div>

        {/* Change Password Form */}
        <div className="card p-6">
          <h3 className="font-semibold text-neutral-900 mb-4">Change Password</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Current Password</label>
              <input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))} className="input-field w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">New Password</label>
              <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))} className="input-field w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Confirm New Password</label>
              <input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))} className="input-field w-full" />
            </div>
            <Button loading={changingPassword} onClick={handlePasswordChange}>Change Password</Button>
          </div>
        </div>
      </div>
    </PageHeader>
  );
}
