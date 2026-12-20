import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, MapPin, Package, Plus, Trash2, UserRound } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('profile');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    name: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false,
  });
  const [deleteAddrId, setDeleteAddrId] = useState(null);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.patch('/api/auth/profile', { name, phone });
      updateUser(res.data.data.user);
      toast('Profile updated.');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.patch('/api/auth/password', { currentPassword, newPassword });
      if (res.data.data?.token) {
        localStorage.setItem('ss_token', res.data.data.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('Password updated successfully.');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not change password.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/auth/addresses', addrForm);
      updateUser(res.data.data.user);
      setShowAddrForm(false);
      setAddrForm({
        label: 'Home',
        name: user?.name || '',
        phone: user?.phone || '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false,
      });
      toast('Address saved.');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not save address.'), 'error');
    }
  };

  const handleDeleteAddress = async () => {
    try {
      const res = await api.delete(`/api/auth/addresses/${deleteAddrId}`);
      updateUser(res.data.data.user);
      toast('Address removed.', 'info');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not delete address.'), 'error');
    } finally {
      setDeleteAddrId(null);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      const res = await api.patch(`/api/auth/addresses/${addressId}`, { isDefault: true });
      updateUser(res.data.data.user);
      toast('Default address updated.');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not update default address.'), 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <p className="eyebrow mb-2">Your account</p>
          <h1 className="font-serif text-4xl font-medium">Hi, {user?.name?.split(' ')[0]}</h1>
          <p className="text-sm text-muted mt-1">{user?.email}</p>
        </div>
        <Link to="/orders" className="btn-outline py-2 px-4 text-xs">
          <Package size={15} /> View my orders
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-line mb-8 overflow-x-auto">
        {[
          { id: 'profile', label: 'Profile details', icon: UserRound },
          { id: 'addresses', label: 'Saved addresses', icon: MapPin },
          { id: 'security', label: 'Password & security', icon: KeyRound },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === id
                ? 'border-ink text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="card p-6 sm:p-8 max-w-xl space-y-4">
          <h2 className="font-serif text-2xl font-medium mb-2">Personal information</h2>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Full name</span>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Email address</span>
            <input disabled value={user?.email || ''} className="input-field bg-cream text-muted" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Phone number</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="input-field"
            />
          </label>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-medium">Saved addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddrForm((v) => !v)}
              className="btn-primary py-2 px-4 text-xs"
            >
              <Plus size={15} /> {showAddrForm ? 'Cancel' : 'Add address'}
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={handleAddAddress} className="card p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1">
                  <span className="text-xs text-muted">Label</span>
                  <input
                    required
                    value={addrForm.label}
                    onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                    className="input-field"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">Recipient name</span>
                  <input
                    value={addrForm.name}
                    onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })}
                    className="input-field"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">Phone</span>
                  <input
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    className="input-field"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs text-muted">Street address *</span>
                <input
                  required
                  value={addrForm.line1}
                  onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                  className="input-field"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1">
                  <span className="text-xs text-muted">City *</span>
                  <input
                    required
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="input-field"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">State *</span>
                  <input
                    required
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="input-field"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">Postal code *</span>
                  <input
                    required
                    value={addrForm.postalCode}
                    onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                    className="input-field"
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  className="accent-ink"
                />
                Set as default delivery address
              </label>
              <div>
                <button type="submit" className="btn-primary py-2.5 px-5 text-xs">
                  Save address
                </button>
              </div>
            </form>
          )}

          {(!user?.addresses || user.addresses.length === 0) ? (
            <div className="card p-8 text-center text-sm text-muted">
              No saved addresses yet. Add one for faster checkout.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {user.addresses.map((addr) => (
                <div key={addr._id} className="card p-5 space-y-2 text-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs uppercase font-semibold tracking-wider">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="bg-lime/50 text-ink text-[10px] font-mono px-2 py-0.5 uppercase">
                          Default
                        </span>
                      )}
                    </div>
                    {addr.name && <p className="font-medium">{addr.name}</p>}
                    <p className="text-muted">{addr.line1}</p>
                    {addr.line2 && <p className="text-muted">{addr.line2}</p>}
                    <p className="text-muted">
                      {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-line">
                    {!addr.isDefault ? (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr._id)}
                        className="text-xs underline text-muted hover:text-ink"
                      >
                        Make default
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteAddrId(addr._id)}
                      className="text-xs inline-flex items-center gap-1 text-rose-700 hover:underline"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'security' && (
        <form onSubmit={handleChangePassword} className="card p-6 sm:p-8 max-w-xl space-y-4">
          <h2 className="font-serif text-2xl font-medium mb-2">Change password</h2>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Current password</span>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">New password</span>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars, with letter & number"
              className="input-field"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Confirm new password</span>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-field"
            />
          </label>
          <button type="submit" disabled={savingPassword} className="btn-primary">
            {savingPassword ? 'Updating...' : 'Update password'}
          </button>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(deleteAddrId)}
        title="Delete saved address?"
        message="This address will be removed from your account profile."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDeleteAddress}
        onCancel={() => setDeleteAddrId(null)}
      />
    </div>
  );
}
