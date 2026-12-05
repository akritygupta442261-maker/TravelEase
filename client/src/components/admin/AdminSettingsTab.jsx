import { useState } from 'react';
import { KeyRound, Shield, User } from 'lucide-react';

export default function AdminSettingsTab({ user, isDemo, onUpdateProfile, onChangePassword, onNotify }) {
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    preferredCurrency: user?.preferredCurrency || 'INR',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile(profile);
      onNotify({ type: 'success', title: 'Admin profile updated' });
    } catch (err) {
      onNotify({ type: 'error', title: 'Update failed', description: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (isDemo) {
      onNotify({ type: 'info', title: 'Demo Mode', description: 'Password changes require a live MongoDB backend session.' });
      return;
    }
    setSavingPw(true);
    try {
      await onChangePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      onNotify({ type: 'success', title: 'Password updated' });
    } catch (err) {
      onNotify({ type: 'error', title: 'Password change failed', description: err.message });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-editorial text-3xl font-medium text-ocean-950">Admin Settings</h2>
        <p className="mt-1 text-sm text-ink-500">Manage administrator profile details, credentials, and operational console preferences.</p>
      </div>

      <div className="grid gap-7 lg:grid-cols-12">
        <form onSubmit={handleProfileSave} className="space-y-4 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:p-7 lg:col-span-7">
          <h3 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-ocean-950">
            <User className="h-5 w-5 text-gold-600" /> Administrator Profile
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">Full Name</label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">Work Phone</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">Operations Bio</label>
            <textarea
              rows={2}
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 transition hover:bg-ocean-800 disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <div className="space-y-6 lg:col-span-5">
          <form onSubmit={handlePasswordSave} className="space-y-4 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card">
            <h3 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-ocean-950">
              <KeyRound className="h-5 w-5 text-gold-600" /> Security &amp; Password
            </h3>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Current Password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password (min 6 chars)"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={savingPw}
              className="w-full rounded-full border border-ocean-900/20 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 transition hover:bg-ocean-900 hover:text-ivory-50 disabled:opacity-60"
            >
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          <div className="rounded-3xl border border-gold-400/25 bg-ocean-950 p-6 text-ivory-100 shadow-card">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">
              <Shield className="h-4 w-4" /> Role &amp; Environment
            </p>
            <div className="mt-3 space-y-1.5 text-xs text-ivory-200/80">
              <p>Signed in as: <strong className="text-white">{user?.email}</strong></p>
              <p>Access Role: <strong className="uppercase text-gold-300">{user?.role}</strong></p>
              <p>Session Mode: <strong className="text-white">{isDemo ? 'Client Demo Mode' : 'Live MongoDB + JWT'}</strong></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
