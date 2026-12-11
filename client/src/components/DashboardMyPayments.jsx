import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  Eye,
  FileText,
  Printer,
  RefreshCw,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import {
  createPaymentOrder,
  fetchBookingPaymentStatus,
  fetchMyPayments,
  verifyBookingPayment,
} from '../services/bookingService';
import DemoPaymentModal from './DemoPaymentModal';
import Modal from './Modal';

function getPaymentBadgeMeta(status) {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'PAID' || s === 'SUCCESS') {
    return {
      label: 'SUCCESS',
      classes: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-800',
    };
  }
  if (s === 'FAILED') {
    return {
      label: 'FAILED',
      classes: 'border-red-500/35 bg-red-500/15 text-red-700',
    };
  }
  if (s === 'REFUNDED') {
    return {
      label: 'REFUNDED',
      classes: 'border-slate-400/40 bg-slate-500/15 text-slate-700',
    };
  }
  return {
    label: 'PENDING',
    classes: 'border-amber-500/35 bg-amber-500/15 text-amber-800',
  };
}

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const STATUS_FILTERS = ['ALL', 'SUCCESS', 'PENDING', 'FAILED', 'REFUNDED'];

export default function DashboardMyPayments({
  isDemo = false,
  syncTrigger,
  onBookingUpdated,
  onNotify,
}) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [payingId, setPayingId] = useState(null);
  const [simulatingDemo, setSimulatingDemo] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [demoPayModal, setDemoPayModal] = useState(null);
  const [detailModal, setDetailModal] = useState({ type: null, payment: null, liveStatus: null });
  const paymentLockRef = useRef(false);

  const loadPayments = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const list = await fetchMyPayments({ isDemo });
      setPayments(Array.isArray(list) ? list : []);
    } catch (err) {
      if (!silent) setError(err?.message || 'Unable to load your payment records.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadPayments({ silent: payments.length > 0 });
  }, [loadPayments, syncTrigger]);

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return payments;
    return payments.filter(
      (p) => getPaymentBadgeMeta(p.status).label === statusFilter
    );
  }, [payments, statusFilter]);

  const handlePayOrRetry = async (record) => {
    const bookingId = record.bookingId || record.booking?._id;
    if (!bookingId) return;
    setPayingId(bookingId);
    try {
      const order = await createPaymentOrder(bookingId, { isDemo });
      const activeBooking = {
        ...(record.booking || {
          _id: bookingId,
          bookingCode: record.bookingCode,
          destinationName: record.destinationName || record.packageTitle,
          package: { title: record.packageTitle },
        }),
        pricing: order.pricing || record.booking?.pricing || { totalAmount: record.amount },
      };

      if (order.priceChanged) {
        onBookingUpdated?.(activeBooking);
        onNotify?.({
          type: 'info',
          title: 'Package Price Updated',
          description: `Total updated from ${formatCurrency(order.previousTotal)} to ${formatCurrency(order.updatedTotal)} before payment.`,
        });
      }

      if (order.mode === 'Razorpay' && order.keyId) {
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded) throw new Error('Could not load Razorpay Checkout SDK.');
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'TravelEase Voyages',
          description: `${record.packageTitle} (${record.bookingCode})`,
          order_id: order.orderId,
          prefill: {
            name: record.booking?.leadContact?.name || '',
            email: record.booking?.leadContact?.email || '',
            contact: record.booking?.leadContact?.phone || '',
          },
          theme: { color: '#0B2B26' },
          handler: async (response) => {
            try {
              const verified = await verifyBookingPayment(
                {
                  bookingId,
                  mode: 'Razorpay',
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                },
                { isDemo }
              );
              onBookingUpdated?.(verified);
              await loadPayments();
              onNotify?.({
                type: 'success',
                title: 'Payment Verified & Trip Confirmed',
                description: `Booking ${verified.bookingCode} is now confirmed.`,
              });
            } catch (err) {
              onNotify?.({ type: 'error', title: 'Payment verification failed', description: err.message });
            }
          },
        });
        rzp.open();
        setPayingId(null);
        return;
      }

      setDemoPayModal({ booking: activeBooking, order });
    } catch (err) {
      onNotify?.({ type: 'error', title: 'Unable to initiate payment', description: err.message });
    } finally {
      setPayingId(null);
    }
  };

  const handleSimulateDemoPayment = async ({ method, outcome }) => {
    if (!demoPayModal || paymentLockRef.current) return;
    paymentLockRef.current = true;
    setSimulatingDemo(true);
    setPayingId(demoPayModal.booking._id);
    try {
      const updated = await verifyBookingPayment(
        {
          bookingId: demoPayModal.booking._id,
          mode: 'Demo',
          method,
          outcome,
        },
        { isDemo }
      );
      setDemoPayModal(null);
      if (updated) onBookingUpdated?.(updated);
      await loadPayments({ silent: true });

      if (outcome === 'SUCCESS') {
        onNotify?.({
          type: 'success',
          title: 'Demo Payment Verified',
          description: `Booking ${updated?.bookingCode || ''} moved to Trips & Bookings.`,
        });
      } else if (outcome === 'FAILED') {
        onNotify?.({
          type: 'error',
          title: 'Demo Payment Failed',
          description: `Transaction ${updated?.razorpayPaymentId || ''} failed. You can retry anytime.`,
        });
      } else {
        onNotify?.({
          type: 'info',
          title: 'Demo Payment Pending',
          description: 'Status remains PENDING until payment completes.',
        });
      }
    } catch (err) {
      onNotify?.({ type: 'error', title: 'Payment verification failed', description: err.message });
    } finally {
      paymentLockRef.current = false;
      setSimulatingDemo(false);
      setPayingId(null);
    }
  };

  const handleCheckStatus = async (record) => {
    const bookingId = record.bookingId || record.booking?._id;
    if (!bookingId) return;
    setCheckingId(record._id);
    try {
      const info = await fetchBookingPaymentStatus(bookingId, { isDemo });
      setDetailModal({ type: 'details', payment: record, liveStatus: info });
      onNotify?.({
        type: 'info',
        title: `Payment Status: ${getPaymentBadgeMeta(info.paymentStatus).label}`,
        description: `Ref ${info.bookingCode} · Txn: ${info.transactionId || '—'}`,
      });
    } catch (err) {
      onNotify?.({ type: 'error', title: 'Could not check status', description: err.message });
    } finally {
      setCheckingId(null);
    }
  };

  return (
    <section aria-labelledby="my-payments-heading" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">
            <Wallet className="h-3.5 w-3.5" /> Payment History &amp; Receipts
          </span>
          <h2 id="my-payments-heading" className="mt-1 font-editorial text-3xl text-ocean-950">
            My Payments ({filtered.length})
          </h2>
          <p className="text-sm text-ink-500">
            Track your transaction history, check payment status, complete pending checkouts, retry failed payments, and print receipts.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter payments by status">
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
                statusFilter === tab
                  ? 'bg-ocean-900 text-ivory-50'
                  : 'border border-ink-900/15 bg-ivory-50 text-ink-700 hover:bg-sand-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-3xl bg-ivory-50 p-10 text-center text-sm text-ink-500 shadow-card">
          Loading your payment records...
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-red-300 bg-red-50 p-8 text-center">
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            type="button"
            onClick={loadPayments}
            className="mt-4 rounded-full bg-ocean-900 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ivory-50"
          >
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-12 text-center shadow-card">
          <Wallet className="mx-auto h-9 w-9 text-gold-600" />
          <h3 className="mt-3 font-editorial text-2xl text-ocean-950">
            {payments.length === 0 ? 'No payment records yet' : 'No matching payment records'}
          </h3>
          <p className="mt-1 text-xs text-ink-500">
            {payments.length === 0
              ? 'Your booking transactions, demo simulations, and payment receipts will appear here.'
              : 'Select a different payment status filter to see more records.'}
          </p>
          {payments.length === 0 && (
            <Link
              to="/packages"
              className="mt-5 inline-block rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50"
            >
              Explore Packages
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => {
            const badge = getPaymentBadgeMeta(rec.status);
            const modeLabel =
              rec.isDemo === false || String(rec.paymentMode || '').toUpperCase() === 'LIVE'
                ? 'LIVE'
                : 'DEMO';
            const bookingId = rec.bookingId || rec.booking?._id;
            const isPaying = payingId === bookingId;
            const isChecking = checkingId === rec._id;

            return (
              <article
                key={rec._id}
                className="flex flex-col justify-between gap-5 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card lg:flex-row lg:items-center"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-ocean-950">
                      Txn: {rec.transactionId || '—'}
                    </span>
                    <span className="rounded-full bg-sand-100 px-3 py-0.5 font-mono text-[11px] font-semibold text-ocean-900">
                      Booking: {rec.bookingCode}
                    </span>
                    <span className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${badge.classes}`}>
                      {badge.label}
                    </span>
                    <span className="rounded-full bg-ocean-900/10 px-2.5 py-0.5 text-[10px] font-bold text-ocean-900">
                      {modeLabel}
                    </span>
                  </div>

                  <h3 className="font-editorial text-2xl font-semibold text-ocean-950">
                    {rec.packageTitle}
                  </h3>

                  <div className="grid gap-x-6 gap-y-1.5 text-xs text-ink-600 sm:grid-cols-2 lg:grid-cols-3">
                    <span>
                      <strong>Payment Method:</strong> {rec.paymentMethod || 'Demo'}
                    </span>
                    <span>
                      <strong>Payment Date:</strong> {formatDateTime(rec.paymentDate)}
                    </span>
                    <span>
                      <strong>Booking Status:</strong> {rec.booking?.status || '—'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  <div className="mr-2 text-left lg:text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                      Amount (INR)
                    </p>
                    <p className="font-editorial text-2xl font-semibold text-ocean-950">
                      {formatCurrency(rec.amount || 0)}
                    </p>
                  </div>

                  {rec.canPayNow && (
                    <button
                      type="button"
                      disabled={isPaying}
                      onClick={() => handlePayOrRetry(rec)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {isPaying ? 'Processing...' : 'Pay Now'}
                    </button>
                  )}

                  {rec.canRetry && (
                    <button
                      type="button"
                      disabled={isPaying}
                      onClick={() => handlePayOrRetry(rec)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {isPaying ? 'Processing...' : 'Retry Payment'}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isChecking}
                    onClick={() => handleCheckStatus(rec)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                    {isChecking ? 'Checking...' : 'Check Payment Status'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDetailModal({ type: 'details', payment: rec, liveStatus: null })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Payment Details
                  </button>

                  {(badge.label === 'SUCCESS' || badge.label === 'REFUNDED') && (
                    <button
                      type="button"
                      onClick={() => setDetailModal({ type: 'receipt', payment: rec, liveStatus: null })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
                    >
                      <FileText className="h-3.5 w-3.5" /> Receipt
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Demo Payment Modal for Pay Now / Retry Payment */}
      <DemoPaymentModal
        isOpen={Boolean(demoPayModal)}
        onClose={() => { if (!simulatingDemo) setDemoPayModal(null); }}
        booking={demoPayModal?.booking}
        order={demoPayModal?.order}
        processing={simulatingDemo}
        onSimulateOutcome={handleSimulateDemoPayment}
      />

      {/* Payment Details & Printable Receipt Modal */}
      <Modal
        isOpen={Boolean(detailModal.payment)}
        onClose={() => setDetailModal({ type: null, payment: null, liveStatus: null })}
        subtitle={detailModal.payment?.bookingCode}
        title={detailModal.type === 'receipt' ? 'Payment Receipt' : 'Payment Details'}
      >
        {detailModal.payment && detailModal.type === 'details' && (() => {
          const rec = detailModal.payment;
          const live = detailModal.liveStatus;
          const badge = getPaymentBadgeMeta(live?.paymentStatus || rec.status);
          const mode =
            rec.isDemo === false || String(live?.paymentMode || rec.paymentMode || '').toUpperCase() === 'LIVE'
              ? 'LIVE'
              : 'DEMO';
          const attempts = live?.attempts || rec.attempts || [];

          return (
            <div className="space-y-4 text-sm text-ink-700">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sand-100/80 p-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Status</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${badge.classes}`}>
                      {badge.label}
                    </span>
                    <span className="rounded-full bg-ocean-900/10 px-2.5 py-0.5 text-[10px] font-bold text-ocean-900">
                      {mode} MODE
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Amount Paid</p>
                  <p className="font-editorial text-2xl font-semibold text-ocean-950">
                    {formatCurrency(live?.amount ?? rec.amount ?? 0)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-ink-900/10 bg-ivory-50 p-4 text-xs">
                <p><strong>Transaction ID:</strong> <span className="font-mono">{live?.transactionId || rec.transactionId || '—'}</span></p>
                <p><strong>Booking ID:</strong> {rec.bookingCode}</p>
                <p><strong>Package:</strong> {rec.packageTitle}</p>
                <p><strong>Order Reference:</strong> <span className="font-mono">{live?.orderId || rec.orderId || '—'}</span></p>
                <p><strong>Payment Method:</strong> {live?.paymentMethod || rec.paymentMethod || 'Demo'}</p>
                <p><strong>Payment Date:</strong> {formatDateTime(rec.paymentDate)}</p>
                {rec.booking?.refundDetails?.status && rec.booking.refundDetails.status !== 'None' && (
                  <p><strong>Refund Status:</strong> {rec.booking.refundDetails.status}</p>
                )}
                {mode === 'DEMO' && (
                  <p className="pt-1 text-[11px] font-medium text-amber-800">
                    Simulated DEMO transaction — no real money was transferred.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-ink-900/10 p-4 text-xs">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                  Booking Attempt History ({attempts.length})
                </p>
                {attempts.length === 0 ? (
                  <p className="text-ink-500">No payment attempts recorded for this booking yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {attempts.map((att, idx) => {
                      const attBadge = getPaymentBadgeMeta(att.status);
                      return (
                        <li
                          key={att._id || att.transactionId || idx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand-100/60 px-3 py-2"
                        >
                          <div>
                            <p className="font-mono text-[11px] font-semibold text-ocean-950">{att.transactionId}</p>
                            <p className="text-[11px] text-ink-500">
                              {att.paymentMethod || 'Demo'} · {formatDateTime(att.createdAt)}
                            </p>
                          </div>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${attBadge.classes}`}>
                            {attBadge.label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="flex justify-end gap-2">
                {(rec.canPayNow || rec.canRetry) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = rec;
                      setDetailModal({ type: null, payment: null, liveStatus: null });
                      handlePayOrRetry(target);
                    }}
                    className="rounded-full bg-gold-400 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950"
                  >
                    {rec.canRetry ? 'Retry Payment' : 'Pay Now'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailModal({ type: null, payment: null, liveStatus: null })}
                  className="rounded-full bg-ocean-900 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ivory-50"
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}

        {detailModal.payment && detailModal.type === 'receipt' && (() => {
          const rec = detailModal.payment;
          const bk = rec.booking || {};
          const mode =
            rec.isDemo === false || String(rec.paymentMode || '').toUpperCase() === 'LIVE'
              ? 'LIVE (Razorpay)'
              : `DEMO (${rec.paymentMethod || 'Demo'})`;
          const badge = getPaymentBadgeMeta(rec.status);

          return (
            <div className="space-y-4 text-sm text-ink-700">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
                <p className="font-semibold uppercase tracking-wider text-emerald-800">
                  Payment Receipt · {rec.bookingCode}
                </p>
                <p className="mt-1 text-emerald-900">
                  Recorded on {formatDateTime(rec.paymentDate)}
                </p>
              </div>
              <div className="space-y-1.5 rounded-2xl bg-sand-100/70 p-4 text-xs">
                <p><strong>Package:</strong> {rec.packageTitle}</p>
                <p><strong>Payment Mode:</strong> {mode}</p>
                <p><strong>Transaction ID:</strong> <span className="font-mono">{rec.transactionId || '—'}</span></p>
                <p><strong>Order Reference:</strong> <span className="font-mono">{rec.orderId || '—'}</span></p>
                <p><strong>Payment Status:</strong> {badge.label}</p>
              </div>
              <div className="space-y-2 rounded-2xl border border-ink-900/10 p-4 text-xs">
                <div className="flex justify-between">
                  <span>Package Subtotal</span>
                  <span>{formatCurrency(bk.pricing?.subtotal ?? rec.amount ?? 0)}</span>
                </div>
                {bk.pricing?.conciergeFee > 0 && (
                  <div className="flex justify-between">
                    <span>Concierge &amp; Taxes</span>
                    <span>{formatCurrency(bk.pricing.conciergeFee)}</span>
                  </div>
                )}
                {bk.pricing?.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({bk.couponCode})</span>
                    <span>-{formatCurrency(bk.pricing.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-ink-900/10 pt-2 text-base font-semibold text-ocean-950">
                  <span>Amount Paid</span>
                  <span>{formatCurrency(rec.amount ?? bk.pricing?.totalAmount ?? 0)}</span>
                </div>
              </div>
              <div className="flex justify-end gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ocean-900 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ivory-50 hover:bg-ocean-800"
                >
                  <Printer className="h-3.5 w-3.5" /> Download / Print Receipt
                </button>
                <button
                  type="button"
                  onClick={() => setDetailModal({ type: null, payment: null, liveStatus: null })}
                  className="rounded-full border border-ink-900/15 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink-700"
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </section>
  );
}
