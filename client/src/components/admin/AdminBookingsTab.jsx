import { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  Users,
  XCircle,
} from 'lucide-react';
import Modal from '../Modal';
import {
  ConfirmDialog,
  EmptyState,
  PaginationBar,
  StatusBadge,
  formatAdminDate,
  formatAdminDateTime,
  formatCurrency,
} from './AdminShared';

const PAGE_SIZE = 8;

const STATUS_OPTIONS = ['All', 'Pending', 'PENDING_PAYMENT', 'Confirmed', 'Completed', 'Cancelled'];

function buildBookingTimeline(bk) {
  if (Array.isArray(bk.statusHistory) && bk.statusHistory.length > 0) {
    return bk.statusHistory;
  }
  const events = [
    {
      status: bk.status === 'PENDING_PAYMENT' ? 'PENDING_PAYMENT' : 'Pending',
      note: 'Reservation created in system',
      updatedByName: bk.leadContact?.name || bk.user?.name || 'Customer',
      timestamp: bk.createdAt,
    },
  ];
  if (bk.confirmedAt || bk.status === 'Confirmed' || bk.status === 'Completed') {
    events.push({
      status: 'Confirmed',
      note: bk.paymentStatus === 'Paid' ? 'Payment verified and booking confirmed' : 'Confirmed by admin',
      updatedByName: 'System',
      timestamp: bk.confirmedAt || bk.updatedAt || bk.createdAt,
    });
  }
  if (bk.status === 'Completed') {
    events.push({
      status: 'Completed',
      note: 'Journey marked completed',
      updatedByName: 'Admin',
      timestamp: bk.updatedAt || bk.createdAt,
    });
  }
  if (bk.status === 'Cancelled') {
    events.push({
      status: 'Cancelled',
      note: bk.cancellationReason || 'Booking cancelled',
      updatedByName: 'Admin / Customer',
      timestamp: bk.cancelledAt || bk.updatedAt || bk.createdAt,
    });
  }
  return events;
}

export default function AdminBookingsTab({ bookings = [], onUpdateStatus }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [detailBooking, setDetailBooking] = useState(null);
  const [actionModal, setActionModal] = useState({
    open: false,
    booking: null,
    nextStatus: 'Confirmed',
    reason: '',
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      const created = b.createdAt ? new Date(b.createdAt).toISOString().slice(0, 10) : '';
      if (fromDate && created && created < fromDate) return false;
      if (toDate && created && created > toDate) return false;
      if (!q) return true;
      const hay = `${b.bookingCode || ''} ${b.leadContact?.name || ''} ${b.leadContact?.email || ''} ${
        b.user?.name || ''
      } ${b.user?.email || ''} ${b.package?.title || ''} ${b.destinationName || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [bookings, search, statusFilter, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openStatusEditor = (booking, defaultStatus) => {
    setActionModal({
      open: true,
      booking,
      nextStatus: defaultStatus || booking.status,
      reason: '',
    });
  };

  const handleConfirmUpdate = async () => {
    if (!actionModal.booking) return;
    setBusy(true);
    try {
      const ok = await onUpdateStatus(
        actionModal.booking._id,
        actionModal.nextStatus,
        actionModal.reason
      );
      if (ok !== false) {
        setConfirmOpen(false);
        setActionModal({ open: false, booking: null, nextStatus: 'Confirmed', reason: '' });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-editorial text-3xl font-medium text-ocean-950">
          Booking Management ({filtered.length})
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Review customer reservations, update lifecycle statuses, inspect timelines, and process cancellations.
        </p>
      </div>

      {/* Filters Bar */}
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
            placeholder="Search Booking ID or customer name..."
            aria-label="Search bookings"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by booking status"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 focus:outline-none lg:col-span-3"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'All' ? 'All Statuses' : opt}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 lg:col-span-5">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From booking date"
            className="w-full rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3 py-2.5 text-xs text-ink-900 focus:outline-none"
          />
          <span className="text-xs text-ink-400">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To booking date"
            className="w-full rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3 py-2.5 text-xs text-ink-900 focus:outline-none"
          />
          {(fromDate || toDate || statusFilter !== 'All' || search) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setFromDate('');
                setToDate('');
                setPage(1);
              }}
              className="shrink-0 rounded-full border border-ink-900/15 px-3 py-2 text-[11px] font-semibold text-ocean-900 hover:bg-sand-100"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {paged.length === 0 ? (
        <EmptyState
          title="No matching bookings"
          description="Try adjusting your Booking ID search, status filter, or date range."
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-900/10 bg-sand-100/50 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3.5">Booking ID</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Package &amp; Destination</th>
                    <th className="px-4 py-3.5">Travel Date</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-4 py-3.5">Booking Status</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/10">
                  {paged.map((bk) => {
                    const customerName = bk.leadContact?.name || bk.user?.name || 'Guest';
                    const customerEmail = bk.leadContact?.email || bk.user?.email || '';
                    return (
                      <tr key={bk._id} className="hover:bg-sand-100/35">
                        <td className="px-5 py-4">
                          <span className="font-mono text-xs font-bold text-ocean-950">{bk.bookingCode}</span>
                          <p className="mt-0.5 text-[11px] text-ink-400">{formatAdminDate(bk.createdAt)}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-ocean-950">{customerName}</p>
                          <p className="text-xs text-ink-500">{customerEmail}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-ocean-950">{bk.package?.title || bk.destinationName}</p>
                          <p className="text-xs text-ink-500">{bk.destinationName}</p>
                        </td>
                        <td className="px-4 py-4 text-xs text-ink-700">
                          <span className="block font-medium">{bk.departureDate}</span>
                          <span className="text-ink-500">{bk.travelersCount} travelers</span>
                        </td>
                        <td className="px-4 py-4 font-semibold text-ocean-950">
                          {formatCurrency(bk.pricing?.totalAmount || 0)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge label={bk.status} />
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge label={bk.paymentStatus || 'Pending'} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailBooking(bk)}
                              className="inline-flex items-center gap-1 rounded-xl border border-ink-900/15 px-2.5 py-1.5 text-xs font-semibold text-ocean-900 hover:bg-sand-100"
                            >
                              <Eye className="h-3.5 w-3.5" /> Details
                            </button>
                            {bk.status !== 'Cancelled' && bk.status !== 'Completed' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openStatusEditor(bk, bk.status === 'Confirmed' ? 'Completed' : 'Confirmed')}
                                  className="rounded-xl bg-ocean-900 px-2.5 py-1.5 text-xs font-semibold text-ivory-50 hover:bg-ocean-800"
                                >
                                  Update
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openStatusEditor(bk, 'Cancelled')}
                                  className="rounded-xl border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                          </div>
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

      {/* Booking Detail & Timeline Modal */}
      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        subtitle={detailBooking ? `Booking Ref ${detailBooking.bookingCode}` : ''}
        title={detailBooking?.package?.title || detailBooking?.destinationName || 'Booking Details'}
      >
        {detailBooking && (
          <div className="space-y-5 text-xs text-ink-700">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={detailBooking.status} />
              <StatusBadge label={detailBooking.paymentStatus || 'Pending'} />
              <span className="rounded-full bg-sand-100 px-3 py-0.5 font-medium text-ocean-900">
                Mode: {detailBooking.paymentMode || 'Demo'}
              </span>
            </div>

            <div className="grid gap-3 rounded-2xl border border-ink-900/10 bg-sand-100/50 p-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Customer Contact</p>
                <p className="text-sm font-semibold text-ocean-950">
                  {detailBooking.leadContact?.name || detailBooking.user?.name || 'Guest'}
                </p>
                <p className="inline-flex items-center gap-1 text-ink-600">
                  <Mail className="h-3 w-3" /> {detailBooking.leadContact?.email || detailBooking.user?.email || '—'}
                </p>
                {detailBooking.leadContact?.phone && (
                  <p className="flex items-center gap-1 text-ink-600">
                    <Phone className="h-3 w-3" /> {detailBooking.leadContact.phone}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Trip &amp; Pricing</p>
                <p className="flex items-center gap-1 font-medium text-ocean-950">
                  <MapPin className="h-3 w-3 text-gold-600" /> {detailBooking.destinationName}
                </p>
                <p className="flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-gold-600" /> Departure: {detailBooking.departureDate}
                </p>
                <p className="flex items-center gap-1">
                  <Users className="h-3 w-3 text-gold-600" /> {detailBooking.travelersCount} Travelers
                </p>
                <p className="font-semibold text-ocean-950">
                  Total: {formatCurrency(detailBooking.pricing?.totalAmount || 0)}
                </p>
                {detailBooking.ticketId && (
                  <p className="font-mono text-[11px] text-ocean-900">
                    Ticket: {detailBooking.ticketId} {detailBooking.status === 'Cancelled' ? '(Invalid)' : ''}
                  </p>
                )}
              </div>
            </div>

            {detailBooking.leadContact?.specialRequests && (
              <div className="rounded-2xl bg-ivory-50 p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Special Requests</p>
                <p className="mt-1 text-ink-700">{detailBooking.leadContact.specialRequests}</p>
              </div>
            )}

            {Array.isArray(detailBooking.travelersInfo) && detailBooking.travelersInfo.length > 0 && (
              <div className="rounded-2xl border border-ink-900/10 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Traveler Manifest</p>
                <ul className="mt-2 space-y-1.5">
                  {detailBooking.travelersInfo.map((t, i) => (
                    <li key={`${t.fullName}-${i}`} className="flex justify-between rounded-xl bg-sand-100/60 px-3 py-1.5">
                      <span className="font-medium text-ocean-950">{i + 1}. {t.fullName}</span>
                      <span className="text-ink-500">{t.age ? `${t.age} yrs` : 'Adult'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detailBooking.status === 'Cancelled' && (
              <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 text-red-900">
                <p className="font-semibold">Cancellation Details</p>
                <p className="mt-1">Reason: {detailBooking.cancellationReason || '—'}</p>
                {detailBooking.refundDetails?.status && detailBooking.refundDetails.status !== 'None' && (
                  <p className="mt-1">
                    Refund Tracking: <strong>{detailBooking.refundDetails.status}</strong>
                    {detailBooking.refundDetails.note ? ` — ${detailBooking.refundDetails.note}` : ''}
                  </p>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-ink-900/10 p-4">
              <p className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                <Clock className="h-3.5 w-3.5 text-gold-600" /> Booking History &amp; Status Timeline
              </p>
              <ol className="space-y-3 border-l-2 border-gold-400/50 pl-4">
                {buildBookingTimeline(detailBooking).map((entry, idx) => (
                  <li key={`${entry.status}-${idx}`} className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={entry.status} />
                      <span className="text-[11px] text-ink-400">{formatAdminDateTime(entry.timestamp)}</span>
                    </div>
                    <p className="text-ink-700">{entry.note}</p>
                    <p className="text-[10px] text-ink-400">By {entry.updatedByName || 'System'}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Modal>

      {/* Update Booking Status / Cancel Modal */}
      <Modal
        isOpen={actionModal.open}
        onClose={() => setActionModal({ open: false, booking: null, nextStatus: 'Confirmed', reason: '' })}
        subtitle={actionModal.booking?.bookingCode}
        title="Update Booking Status"
      >
        {actionModal.booking && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmOpen(true);
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="mb-1 block font-semibold text-ocean-900">New Booking Status</label>
              <select
                value={actionModal.nextStatus}
                onChange={(e) => setActionModal({ ...actionModal, nextStatus: e.target.value })}
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2.5 text-sm focus:outline-none"
              >
                <option value="Pending">Pending</option>
                <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed (requires Paid payment)</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-ocean-900">
                {actionModal.nextStatus === 'Cancelled' ? 'Cancellation Reason (Required)' : 'Status Note (Optional)'}
              </label>
              <textarea
                rows={3}
                required={actionModal.nextStatus === 'Cancelled'}
                value={actionModal.reason}
                onChange={(e) => setActionModal({ ...actionModal, reason: e.target.value })}
                placeholder={
                  actionModal.nextStatus === 'Cancelled'
                    ? 'Explain reason for cancellation (recorded in booking timeline)...'
                    : 'Optional audit note...'
                }
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionModal({ open: false, booking: null, nextStatus: 'Confirmed', reason: '' })}
                className="rounded-full border border-ink-900/15 px-5 py-2 font-semibold text-ink-700"
              >
                Close
              </button>
              <button
                type="submit"
                className={`inline-flex items-center gap-1.5 rounded-full px-6 py-2 font-semibold uppercase tracking-wider text-ivory-50 ${
                  actionModal.nextStatus === 'Cancelled' ? 'bg-red-700 hover:bg-red-800' : 'bg-ocean-900 hover:bg-ocean-800'
                }`}
              >
                {actionModal.nextStatus === 'Cancelled' && <XCircle className="h-3.5 w-3.5" />}
                Apply Status Change
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        danger={actionModal.nextStatus === 'Cancelled'}
        loading={busy}
        title={`Confirm Status Change to ${actionModal.nextStatus}`}
        description={
          actionModal.nextStatus === 'Cancelled'
            ? `Are you sure you want to cancel booking ${actionModal.booking?.bookingCode}? Paid Razorpay transactions will trigger a gateway refund if configured, otherwise flagged as Refund Required.`
            : `Confirm updating booking ${actionModal.booking?.bookingCode} to ${actionModal.nextStatus}?`
        }
        confirmLabel={actionModal.nextStatus === 'Cancelled' ? 'Confirm Cancellation' : 'Update Status'}
        onConfirm={handleConfirmUpdate}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
