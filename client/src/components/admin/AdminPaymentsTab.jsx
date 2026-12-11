import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, CreditCard, Eye, IndianRupee, RotateCcw, Search } from 'lucide-react';
import Modal from '../Modal';
import {
  EmptyState,
  PaginationBar,
  StatCard,
  StatusBadge,
  formatAdminDateTime,
  formatCurrency,
} from './AdminShared';

const PAGE_SIZE = 10;

export default function AdminPaymentsTab({ payments = { records: [], summary: {} }, onSaveNote }) {
  const records = payments?.records || [];
  const summary = payments?.summary || {};

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const openDetail = (tx) => {
    setDetail(tx);
    setNoteInput(tx.adminNotes || tx.paymentNotes || '');
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!detail || !onSaveNote) return;
    setSavingNote(true);
    try {
      const updated = await onSaveNote(detail._id, noteInput);
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              adminNotes: updated?.paymentNotes ?? noteInput,
              paymentNotes: updated?.paymentNotes ?? noteInput,
            }
          : null
      );
    } finally {
      setSavingNote(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter === 'Successful' && !(r.paymentStatus === 'Paid' && r.bookingStatus !== 'Cancelled')) {
        return false;
      }
      if (statusFilter === 'Pending' && r.paymentStatus !== 'Pending') return false;
      if (statusFilter === 'Failed' && r.paymentStatus !== 'Failed') return false;
      if (statusFilter === 'Refunded' && r.paymentStatus !== 'Refunded') return false;
      if (statusFilter === 'Refund Required' && r.refundStatus !== 'Refund Required') return false;
      if (!q) return true;
      const hay = `${r.transactionRef || ''} ${r.orderRef || ''} ${r.bookingCode || ''} ${
        r.customerName || ''
      } ${r.customerEmail || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [records, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-editorial text-3xl font-medium text-ocean-950">
          Payment Management ({filtered.length})
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Audit payment gateway transactions, settled live collections, demo simulations, failed attempts, and refund tracking.
        </p>
      </div>

      {/* Payment Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Collected Amount"
          value={formatCurrency(summary.collectedRevenue || 0)}
          hint={
            summary.demoVolume > 0
              ? `Live settled only (Demo: ${formatCurrency(summary.demoVolume)})`
              : `${summary.paidCount || 0} successful live settled payments`
          }
          icon={IndianRupee}
          accent="gold"
        />
        <StatCard
          label="Total Refunded Amount"
          value={formatCurrency(summary.refundedAmount || 0)}
          hint={`${summary.refundedCount || 0} gateway-confirmed refunds`}
          icon={RotateCcw}
          accent="teal"
        />
        <StatCard
          label="Refund Tracking (Due)"
          value={formatCurrency(summary.refundDueAmount || 0)}
          hint={`${summary.refundDueCount || 0} cancelled paid awaiting refund`}
          icon={AlertCircle}
          accent="gold"
        />
        <StatCard
          label="Pending & Failed"
          value={`${summary.pendingCount || 0} / ${summary.failedCount || 0}`}
          hint="Pending vs failed attempts"
          icon={CreditCard}
          accent="teal"
        />
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-4 shadow-card lg:grid-cols-12">
        <div className="flex items-center gap-2.5 rounded-2xl bg-sand-100/80 px-4 py-2.5 lg:col-span-6">
          <Search className="h-4 w-4 shrink-0 text-ocean-800" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Transaction ID, Booking ID, or customer..."
            aria-label="Search payment transactions"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 lg:col-span-6 lg:justify-end">
          {['All', 'Successful', 'Pending', 'Failed', 'Refunded', 'Refund Required'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-ocean-900 text-ivory-50'
                  : 'border border-ink-900/15 bg-sand-100/60 text-ink-700 hover:bg-sand-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {paged.length === 0 ? (
        <EmptyState
          title="No payment transactions match filters"
          description="Try clearing the search query or selecting a different payment status."
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-900/10 bg-sand-100/50 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3.5">Transaction ID</th>
                    <th className="px-4 py-3.5">Booking ID</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Mode</th>
                    <th className="px-4 py-3.5">Payment Date</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Refund Tracking</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/10">
                  {paged.map((tx) => {
                    const modeLabel =
                      tx.isDemo === false || String(tx.paymentMode || '').toUpperCase() === 'RAZORPAY' || String(tx.paymentMode || '').toUpperCase() === 'LIVE'
                        ? 'LIVE'
                        : 'DEMO';
                    return (
                      <tr key={tx._id} className="hover:bg-sand-100/35">
                        <td className="px-5 py-4 font-mono text-xs text-ocean-950">
                          {tx.transactionRef !== '—' ? tx.transactionRef : tx.orderRef}
                        </td>
                        <td className="px-4 py-4 font-mono text-xs font-semibold text-ocean-900">
                          {tx.bookingCode}
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-ocean-950">{tx.customerName}</p>
                          <p className="text-xs text-ink-500">{tx.packageTitle}</p>
                        </td>
                        <td className="px-4 py-4 font-semibold text-ocean-950">
                          {formatCurrency(tx.amount)}
                        </td>
                        <td className="px-4 py-4 text-xs font-medium text-ink-700">
                          {tx.paymentMethod || tx.paymentMode}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge label={modeLabel} />
                        </td>
                        <td className="px-4 py-4 text-xs text-ink-600">
                          {formatAdminDateTime(tx.paymentDate || tx.updatedAt || tx.createdAt)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge label={tx.normalizedStatus || tx.paymentStatus} />
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge label={tx.refundStatus || 'None'} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(tx)}
                            className="inline-flex items-center gap-1 rounded-xl border border-ink-900/15 px-2.5 py-1.5 text-xs font-semibold text-ocean-900 hover:bg-sand-100"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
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

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        subtitle={detail ? `Booking ${detail.bookingCode}` : ''}
        title="Transaction & Refund Inspection"
      >
        {detail && (() => {
          const modeLabel =
            detail.isDemo === false || String(detail.paymentMode || '').toUpperCase() === 'RAZORPAY' || String(detail.paymentMode || '').toUpperCase() === 'LIVE'
              ? 'LIVE'
              : 'DEMO';
          const attempts = Array.isArray(detail.attempts) ? detail.attempts : [];
          return (
            <div className="space-y-4 text-xs text-ink-700">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={detail.normalizedStatus || detail.paymentStatus} />
                <StatusBadge label={modeLabel} />
                <StatusBadge label={`Booking: ${detail.bookingStatus}`} />
                <StatusBadge label={detail.refundStatus || 'None'} />
              </div>

              <div className="space-y-1.5 rounded-2xl bg-sand-100/70 p-4">
                <p><strong>Customer:</strong> {detail.customerName} ({detail.customerEmail || '—'})</p>
                <p><strong>Package:</strong> {detail.packageTitle}</p>
                <p><strong>Booking ID / Date:</strong> {detail.bookingCode} · Travel {detail.departureDate || formatAdminDateTime(detail.createdAt)}</p>
                <p><strong>Order Reference:</strong> <span className="font-mono">{detail.orderRef}</span></p>
                <p><strong>Transaction ID:</strong> <span className="font-mono">{detail.transactionRef}</span></p>
                <p><strong>Payment Method:</strong> {detail.paymentMethod || detail.paymentMode} ({modeLabel})</p>
                <p><strong>Amount:</strong> {formatCurrency(detail.amount)}</p>
                <p><strong>Payment Timestamp:</strong> {formatAdminDateTime(detail.paymentDate || detail.updatedAt)}</p>
              </div>

              {/* Payment Attempt History */}
              <div className="rounded-2xl border border-ink-900/10 p-4">
                <p className="font-semibold text-ocean-950">
                  Payment Attempt History ({attempts.length})
                </p>
                {attempts.length === 0 ? (
                  <p className="mt-1.5 text-ink-500">Single transaction state recorded on booking.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {attempts.map((att, idx) => (
                      <li
                        key={att._id || att.transactionId || idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand-100/60 px-3 py-2"
                      >
                        <div>
                          <span className="font-mono font-semibold text-ocean-950">{att.transactionId}</span>
                          <span className="ml-2 text-ink-500">
                            {att.paymentMethod || modeLabel} · {formatAdminDateTime(att.createdAt)}
                          </span>
                        </div>
                        <StatusBadge label={att.status || 'PENDING'} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-ink-900/10 p-4">
                <p className="flex items-center gap-1.5 font-semibold text-ocean-950">
                  <CheckCircle2 className="h-4 w-4 text-gold-600" /> Refund Status &amp; Gateway Policy
                </p>
                <p className="mt-1.5 leading-relaxed text-ink-600">
                  Current Refund Tracking: <strong>{detail.refundStatus}</strong>
                  {detail.refundId && ` (Gateway Refund ID: ${detail.refundId})`}
                </p>
                {detail.refundNote && (
                  <p className="mt-1 text-ink-500">{detail.refundNote}</p>
                )}
                {detail.refundStatus === 'Refund Required' && !detail.refundNote && (
                  <p className="mt-1 text-amber-800">
                    Booking was cancelled after payment. Live Razorpay refund was not automatically settled (Demo or missing gateway keys); track manual settlement before marking refunded.
                  </p>
                )}
              </div>

              {/* Admin Internal Notes */}
              {onSaveNote && (
                <form onSubmit={handleSaveNote} className="space-y-2 rounded-2xl border border-ink-900/10 p-4">
                  <label htmlFor="admin-payment-note" className="block font-semibold text-ocean-950">
                    Internal Admin Audit Note
                  </label>
                  <textarea
                    id="admin-payment-note"
                    rows={2}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add internal reconciliation, UTR, or dispute reference notes..."
                    className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-xs text-ink-900 focus:border-ocean-700 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-ink-400">
                      Admins cannot manually mark unpaid payments as Paid.
                    </span>
                    <button
                      type="submit"
                      disabled={savingNote}
                      className="rounded-full bg-ocean-900 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ivory-50 hover:bg-ocean-800 disabled:opacity-60"
                    >
                      {savingNote ? 'Saving...' : 'Save Note'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
