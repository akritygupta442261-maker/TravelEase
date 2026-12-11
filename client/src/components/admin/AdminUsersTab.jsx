import { useMemo, useState } from 'react';
import { AlertTriangle, Search, ShieldAlert, UserCheck, UserX } from 'lucide-react';
import Modal from '../Modal';
import {
  EmptyState,
  PaginationBar,
  StatusBadge,
  formatAdminDate,
  formatAdminDateTime,
  formatCurrency,
} from './AdminShared';

const PAGE_SIZE = 10;

export default function AdminUsersTab({ users = [], currentUserId, onToggleActive }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [confirmUser, setConfirmUser] = useState(null);
  const [blockReason, setBlockReason] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      const active = u.isActive !== false;
      if (statusFilter === 'active' && !active) return false;
      if (statusFilter === 'blocked' && active) return false;
      if (q) {
        const hay = `${u.name || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleConfirmToggle = async () => {
    if (!confirmUser) return;
    setBusyId(confirmUser._id);
    try {
      await onToggleActive(confirmUser, confirmUser.isActive !== false ? blockReason.trim() : '');
      setConfirmUser(null);
      setBlockReason('');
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
          <option value="active">Active Users</option>
          <option value="blocked">Blocked Users</option>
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
                {paged.map((u) => {
                  const isActive = u.isActive !== false;
                  const isSelf = currentUserId && String(u._id) === String(currentUserId);
                  return (
                    <tr key={u._id} className="hover:bg-sand-100/35">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-ocean-950">{u.name}</p>
                        <p className="text-xs text-ink-500">{u.email}</p>
                        {!isActive && u.blockedReason && (
                          <p className="mt-1 text-[11px] text-red-600">Reason: {u.blockedReason}</p>
                        )}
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
                        <StatusBadge label={isActive ? 'Active' : 'Blocked'} />
                        {!isActive && u.blockedAt && (
                          <span className="mt-1 block text-[10px] text-ink-400">
                            Blocked {formatAdminDate(u.blockedAt)}
                          </span>
                        )}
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
                            onClick={() => {
                              setBlockReason('');
                              setConfirmUser(u);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                              isActive
                                ? 'border border-red-200 text-red-700 hover:bg-red-50'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            {isActive ? 'Block User' : 'Unblock'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-ink-900/10 p-3">
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(confirmUser)}
        onClose={() => {
          setConfirmUser(null);
          setBlockReason('');
        }}
        subtitle="Account Access Control"
        title={confirmUser?.isActive !== false ? 'Block User Account' : 'Unblock User Account'}
      >
        {confirmUser && (
          <div className="space-y-4 text-sm text-ink-700">
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  confirmUser.isActive !== false ? 'bg-red-500/15 text-red-600' : 'bg-emerald-500/15 text-emerald-700'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </span>
              <p className="text-xs leading-relaxed text-ink-600">
                {confirmUser.isActive !== false
                  ? `Block ${confirmUser.name} (${confirmUser.email})? They will immediately lose session access and cannot log in until unblocked. Existing booking and wishlist records remain preserved.`
                  : `Restore account access for ${confirmUser.name} (${confirmUser.email})? They will be able to sign in again immediately.`}
              </p>
            </div>

            {confirmUser.isActive !== false ? (
              <div>
                <label
                  htmlFor="admin-block-reason"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-500"
                >
                  Blocking Reason (Optional)
                </label>
                <textarea
                  id="admin-block-reason"
                  rows={3}
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="e.g., Repeated fraudulent demo attempts or policy violation..."
                  className="w-full rounded-2xl border border-ink-900/15 bg-sand-100/60 px-3.5 py-2.5 text-xs text-ink-900 placeholder:text-ink-400 focus:border-ocean-700 focus:outline-none"
                />
              </div>
            ) : (
              confirmUser.blockedReason && (
                <div className="rounded-2xl border border-ink-900/10 bg-sand-100/70 p-3 text-xs text-ink-600">
                  <strong>Previous Block Reason:</strong> {confirmUser.blockedReason}
                </div>
              )
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmUser(null);
                  setBlockReason('');
                }}
                className="rounded-full border border-ink-900/15 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink-600 hover:bg-sand-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={handleConfirmToggle}
                className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-60 ${
                  confirmUser.isActive !== false ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {busyId
                  ? 'Working...'
                  : confirmUser.isActive !== false
                  ? 'Confirm Block'
                  : 'Confirm Unblock'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
