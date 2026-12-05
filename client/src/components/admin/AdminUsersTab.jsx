import { useMemo, useState } from 'react';
import { Search, ShieldAlert, UserCheck, UserX } from 'lucide-react';
import { EmptyState, StatusBadge, formatAdminDate, formatAdminDateTime, formatCurrency } from './AdminShared';

export default function AdminUsersTab({ users = [], currentUserId, onToggleActive }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      const active = u.isActive !== false;
      if (statusFilter === 'active' && !active) return false;
      if (statusFilter === 'inactive' && active) return false;
      if (q) {
        const hay = `${u.name || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const handleToggle = async (u) => {
    setBusyId(u._id);
    try {
      await onToggleActive(u);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-editorial text-3xl font-medium text-ocean-950">User Management ({filtered.length})</h2>
          <p className="mt-1 text-sm text-ink-500">Search registered travelers and administrators, inspect account activity, and manage access.</p>
        </div>
      </div>

      <div className="grid gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-4 shadow-card sm:grid-cols-12">
        <div className="flex items-center gap-2.5 rounded-2xl bg-sand-100/80 px-4 py-2.5 sm:col-span-6">
          <Search className="h-4 w-4 shrink-0 text-ocean-800" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            aria-label="Search users"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter users by role"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 focus:outline-none sm:col-span-3"
        >
          <option value="all">All Roles</option>
          <option value="user">Travelers (User)</option>
          <option value="admin">Administrators</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter users by account status"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 focus:outline-none sm:col-span-3"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Suspended Only</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No matching users" description="Adjust your search term or role/status filters." />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-900/10 bg-sand-100/50 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                  <th className="px-5 py-3.5">Account</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Registered</th>
                  <th className="px-4 py-3.5">Last Login</th>
                  <th className="px-4 py-3.5">Bookings / Spend</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/10">
                {filtered.map((u) => {
                  const isActive = u.isActive !== false;
                  const isSelf = currentUserId && String(u._id) === String(currentUserId);
                  return (
                    <tr key={u._id} className="hover:bg-sand-100/35">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-ocean-950">{u.name}</p>
                        <p className="text-xs text-ink-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge label={u.role || 'user'} />
                      </td>
                      <td className="px-4 py-4 text-xs text-ink-600">{formatAdminDate(u.createdAt)}</td>
                      <td className="px-4 py-4 text-xs text-ink-600">{formatAdminDateTime(u.lastLoginAt)}</td>
                      <td className="px-4 py-4 text-xs">
                        <span className="font-semibold text-ocean-950">{u.bookingsCount ?? 0}</span> bookings
                        <span className="block text-ink-500">{formatCurrency(u.totalSpent ?? 0)}</span>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge label={isActive ? 'Active' : 'Suspended'} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isSelf ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-400">
                            <ShieldAlert className="h-3.5 w-3.5" /> Current Admin
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === u._id}
                            onClick={() => handleToggle(u)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                              isActive
                                ? 'border border-red-200 text-red-700 hover:bg-red-50'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
