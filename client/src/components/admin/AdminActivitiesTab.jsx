import { useMemo, useState } from 'react';
import { Activity, Search, Shield, User } from 'lucide-react';
import {
  EmptyState,
  PaginationBar,
  StatusBadge,
  formatAdminDateTime,
} from './AdminShared';

const PAGE_SIZE = 15;

const TYPE_GROUPS = [
  { id: 'all', label: 'All Activity Types' },
  { id: 'auth', label: 'Registrations & Logins' },
  { id: 'search', label: 'Destination Searches' },
  { id: 'views', label: 'Package & Destination Views' },
  { id: 'wishlist', label: 'Wishlist Activities' },
  { id: 'bookings', label: 'Bookings & Cancellations' },
  { id: 'payments', label: 'Payment Success & Failures' },
  { id: 'support', label: 'Support Queries' },
  { id: 'admin', label: 'Admin Actions' },
];

function matchesTypeGroup(type, group) {
  if (group === 'all') return true;
  if (group === 'auth') return type === 'login' || type === 'register';
  if (group === 'search') return type === 'search';
  if (group === 'views') return type === 'package_view' || type === 'destination_view';
  if (group === 'wishlist') return type === 'wishlist_add' || type === 'wishlist_remove';
  if (group === 'bookings') {
    return type === 'booking_started' || type === 'booking_created' || type === 'booking_cancelled';
  }
  if (group === 'payments') return type === 'payment_completed' || type === 'payment_failed';
  if (group === 'support') return type === 'support_created';
  if (group === 'admin') return String(type || '').startsWith('admin_');
  return type === group;
}

export default function AdminActivitiesTab({ activities = {} }) {
  const events = useMemo(() => {
    if (Array.isArray(activities?.events) && activities.events.length > 0) {
      return activities.events;
    }
    return [
      ...(activities?.recentLogins || []),
      ...(activities?.searchedDestinations || []),
      ...(activities?.viewedDestinations || []),
      ...(activities?.packageSelections || []),
      ...(activities?.wishlistActivities || []),
      ...(activities?.bookingStartedEvents || []),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [activities]);

  const [search, setSearch] = useState('');
  const [actorFilter, setActorFilter] = useState('all');
  const [typeGroup, setTypeGroup] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const role =
        ev.actorRole === 'admin' || ev.user?.role === 'admin' || String(ev.type || '').startsWith('admin_')
          ? 'admin'
          : 'user';
      if (actorFilter !== 'all' && role !== actorFilter) return false;
      if (!matchesTypeGroup(ev.type, typeGroup)) return false;

      const day = ev.createdAt ? new Date(ev.createdAt).toISOString().slice(0, 10) : '';
      if (fromDate && day && day < fromDate) return false;
      if (toDate && day && day > toDate) return false;

      if (!q) return true;
      const hay = `${ev.userName || ''} ${ev.user?.name || ''} ${ev.userEmail || ''} ${
        ev.user?.email || ''
      } ${ev.type || ''} ${ev.targetName || ''} ${ev.targetSlug || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [events, search, actorFilter, typeGroup, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2.5 font-editorial text-3xl font-medium text-ocean-950">
          <Activity className="h-6 w-6 text-gold-600" /> Activity Logs ({filtered.length})
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Real-time audit trail distinguishing customer journeys from administrator operations.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-4 shadow-card lg:grid-cols-12">
        <div className="flex items-center gap-2.5 rounded-2xl bg-sand-100/80 px-4 py-2.5 lg:col-span-4">
          <Search className="h-4 w-4 shrink-0 text-ocean-800" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by user, email, or action target..."
            aria-label="Search activity logs"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>

        <select
          value={actorFilter}
          onChange={(e) => {
            setActorFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by actor role"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 lg:col-span-2"
        >
          <option value="all">All Actors</option>
          <option value="user">Customer Activities</option>
          <option value="admin">Admin Actions</option>
        </select>

        <select
          value={typeGroup}
          onChange={(e) => {
            setTypeGroup(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by activity type"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 lg:col-span-3"
        >
          {TYPE_GROUPS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 lg:col-span-3">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From activity date"
            className="w-full rounded-2xl border border-ink-900/10 bg-sand-100/80 px-2.5 py-2.5 text-xs"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To activity date"
            className="w-full rounded-2xl border border-ink-900/10 bg-sand-100/80 px-2.5 py-2.5 text-xs"
          />
        </div>
      </div>

      {paged.length === 0 ? (
        <EmptyState
          title="No matching activity events"
          description="Activity logs are captured automatically as travelers and admins interact with TravelEase."
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-900/10 bg-sand-100/50 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-4 py-3.5">Actor</th>
                    <th className="px-4 py-3.5">User</th>
                    <th className="px-4 py-3.5">Event Type</th>
                    <th className="px-5 py-3.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/10">
                  {paged.map((ev, idx) => {
                    const isAdmin =
                      ev.actorRole === 'admin' ||
                      ev.user?.role === 'admin' ||
                      String(ev.type || '').startsWith('admin_');
                    const userName = ev.user?.name || ev.userName || 'Guest Traveler';
                    const userEmail = ev.user?.email || ev.userEmail || '—';

                    return (
                      <tr key={ev._id || `${ev.type}-${idx}`} className="hover:bg-sand-100/35">
                        <td className="px-5 py-3.5 text-xs text-ink-600">
                          {formatAdminDateTime(ev.updatedAt || ev.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1">
                            {isAdmin ? (
                              <Shield className="h-3.5 w-3.5 text-gold-600" />
                            ) : (
                              <User className="h-3.5 w-3.5 text-ocean-700" />
                            )}
                            <StatusBadge label={isAdmin ? 'Admin' : 'Customer'} />
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <p className="font-semibold text-ocean-950">{userName}</p>
                          <p className="text-ink-500">{userEmail}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-full bg-sand-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ocean-900">
                            {String(ev.type || '').replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-700">
                          {ev.targetName || ev.targetSlug || ev.metadata?.bookingCode || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
