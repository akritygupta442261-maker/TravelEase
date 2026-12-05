import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileText,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { createPaymentOrder, verifyBookingPayment } from '../services/bookingService';
import Modal from './Modal';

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

export function getBookingExpiryDate(booking) {
  if (booking?.expiresAt) {
    const explicit = new Date(booking.expiresAt);
    if (!Number.isNaN(explicit.getTime())) return explicit;
  }
  const created = booking?.createdAt ? new Date(booking.createdAt) : null;
  if (!created || Number.isNaN(created.getTime())) return null;

  const holdExpiry = new Date(created.getTime() + 48 * 60 * 60 * 1000);
  if (booking?.departureDate) {
    const dep = new Date(booking.departureDate);
    if (!Number.isNaN(dep.getTime()) && dep.getTime() < holdExpiry.getTime()) {
      return dep;
    }
  }
  return holdExpiry;
}

export function isBookingExpired(booking) {
  if (String(booking?.status).toUpperCase() === 'EXPIRED') return true;
  const expiry = getBookingExpiryDate(booking);
  if (!expiry) return false;
  return expiry.getTime() < Date.now();
}

export function isSavedPendingBooking(booking) {
  const status = String(booking?.status || '').toUpperCase();
  const paymentStatus = String(booking?.paymentStatus || '').toUpperCase();
  if (['CANCELLED', 'CONFIRMED', 'COMPLETED', 'EXPIRED'].includes(status)) return false;
  if (['PAID', 'REFUNDED'].includes(paymentStatus)) return false;
  if (isBookingExpired(booking)) return false;
  return status === 'PENDING' || status === 'PENDING_PAYMENT' || paymentStatus === 'PENDING' || paymentStatus === 'PENDING_PAYMENT' || paymentStatus === 'FAILED';
}

export function isConfirmedPaidBooking(booking) {
  const status = String(booking?.status || '').toUpperCase();
  const paymentStatus = String(booking?.paymentStatus || '').toUpperCase();
  return status === 'CONFIRMED' && paymentStatus === 'PAID';
}

export function isCancellationAllowedByPolicy(booking) {
  if (!booking) return false;
  if (booking.status === 'Cancelled' || booking.status === 'Completed') return false;
  if (booking.departureDate) {
    const dep = new Date(booking.departureDate);
    if (!Number.isNaN(dep.getTime())) {
      const hoursUntilDeparture = (dep.getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursUntilDeparture < 48) return false;
    }
  }
  return true;
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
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

export default function DashboardBookingSections({
  bookings = [],
  loading = false,
  isDemo = false,
  onBookingUpdated,
  onRequestCancel,
  onNotify,
}) {
  const [payingId, setPayingId] = useState(null);
  const [demoPayModal, setDemoPayModal] = useState(null);
  const [modalView, setModalView] = useState({ type: null, booking: null });

  const savedBookings = bookings.filter(isSavedPendingBooking);
  const confirmedTrips = bookings.filter(isConfirmedPaidBooking);

  const handlePayNow = async (booking) => {
    setPayingId(booking._id);
    try {
      const order = await createPaymentOrder(booking._id, { isDemo });

      if (order.mode === 'Razorpay' && order.keyId) {
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded) throw new Error('Could not load Razorpay Checkout SDK.');
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'TravelEase Voyages',
          description: `${booking.package?.title || booking.destinationName} (${booking.bookingCode})`,
          order_id: order.orderId,
          prefill: {
            name: booking.leadContact?.name || '',
            email: booking.leadContact?.email || '',
            contact: booking.leadContact?.phone || '',
          },
          theme: { color: '#0B2B26' },
          handler: async (response) => {
            try {
              const verified = await verifyBookingPayment(
                {
                  bookingId: booking._id,
                  mode: 'Razorpay',
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                },
                { isDemo }
              );
              onBookingUpdated?.(verified);
              onNotify?.({
                type: 'success',
                title: 'Payment Verified & Trip Confirmed',
                description: `Booking ${verified.bookingCode} moved to My Confirmed Trips.`,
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

      setDemoPayModal({ booking, order });
    } catch (err) {
      onNotify?.({ type: 'error', title: 'Unable to initiate payment', description: err.message });
    } finally {
      setPayingId(null);
    }
  };

  const handleAuthorizeDemoPayment = async () => {
    if (!demoPayModal) return;
    setPayingId(demoPayModal.booking._id);
    try {
      const confirmed = await verifyBookingPayment(
        { bookingId: demoPayModal.booking._id, mode: 'Demo' },
        { isDemo }
      );
      setDemoPayModal(null);
      onBookingUpdated?.(confirmed);
      onNotify?.({
        type: 'success',
        title: 'Payment Confirmed',
        description: `Booking ${confirmed.bookingCode} is now in My Confirmed Trips.`,
      });
    } catch (err) {
      onNotify?.({ type: 'error', title: 'Payment verification failed', description: err.message });
    } finally {
      setPayingId(null);
    }
  };

  if (loading) {
    return <div className="rounded-3xl bg-ivory-50 p-10 text-center text-sm text-ink-500">Loading reservations...</div>;
  }

  return (
    <div className="space-y-10">
      {/* 1. MY SAVED BOOKINGS */}
      <section aria-labelledby="saved-bookings-heading" className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">
              <Clock className="h-3.5 w-3.5" /> Awaiting Payment
            </span>
            <h2 id="saved-bookings-heading" className="mt-1 font-editorial text-3xl text-ocean-950">
              My Saved Bookings ({savedBookings.length})
            </h2>
            <p className="text-sm text-ink-500">
              Pending reservations saved for later payment. Complete payment before the expiry window to confirm your trip.
            </p>
          </div>
          <Link
            to="/packages"
            className="self-start rounded-full border border-ocean-900/20 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-ocean-900 hover:text-ivory-50 sm:self-auto"
          >
            Explore Packages
          </Link>
        </div>

        {savedBookings.length === 0 ? (
          <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-10 text-center shadow-card">
            <Clock className="mx-auto h-8 w-8 text-gold-600" />
            <h3 className="mt-3 font-editorial text-2xl text-ocean-950">No saved bookings awaiting payment</h3>
            <p className="mt-1 text-xs text-ink-500">
              Any reservation saved with pending payment will appear here so you can complete checkout anytime.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {savedBookings.map((bk) => {
              const expiryDate = getBookingExpiryDate(bk);
              const isBusy = payingId === bk._id;
              return (
                <article
                  key={bk._id}
                  className="flex flex-col justify-between gap-5 rounded-3xl border border-gold-400/30 bg-ivory-50 p-6 shadow-card lg:flex-row lg:items-center"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold tracking-wider text-ocean-900">{bk.bookingCode}</span>
                      <span className="rounded-full bg-gold-400/25 px-3 py-0.5 text-[11px] font-semibold text-ocean-950">
                        {bk.paymentStatus === 'Failed' ? 'Payment Failed' : 'Pending Payment'}
                      </span>
                    </div>

                    <h3 className="font-editorial text-2xl font-semibold text-ocean-950">
                      {bk.package?.title || bk.destinationName}
                    </h3>

                    <div className="grid gap-x-6 gap-y-1.5 text-xs text-ink-600 sm:grid-cols-2 lg:grid-cols-3">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-gold-600" />
                        <span><strong>Destination:</strong> {bk.destinationName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-gold-600" />
                        <span><strong>Travel Date:</strong> {bk.departureDate}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-gold-600" />
                        <span><strong>Travellers:</strong> {bk.travelersCount}</span>
                      </span>
                      <span>
                        <strong>Booking Date:</strong> {formatDate(bk.createdAt)}
                      </span>
                      <span>
                        <strong>Payment Status:</strong> {bk.paymentStatus || 'Pending'}
                      </span>
                      <span>
                        <strong>Expires:</strong> {formatDateTime(expiryDate)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                    <div className="mr-2 text-left lg:text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Total Payable</p>
                      <p className="font-editorial text-2xl font-semibold text-ocean-950">
                        {formatCurrency(bk.pricing?.totalAmount || 0)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePayNow(bk)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {isBusy ? 'Processing...' : 'Pay Now'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalView({ type: 'details', booking: bk })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestCancel?.(bk)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-300 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-red-700 hover:bg-red-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel Booking
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. MY CONFIRMED TRIPS */}
      <section aria-labelledby="confirmed-trips-heading" className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-ocean-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold-600" /> Verified &amp; Confirmed
            </span>
            <h2 id="confirmed-trips-heading" className="mt-1 font-editorial text-3xl text-ocean-950">
              My Confirmed Trips ({confirmedTrips.length})
            </h2>
            <p className="text-sm text-ink-500">
              Verified paid journeys ready for departure, with receipts, traveller manifests, and policy-based cancellation.
            </p>
          </div>
          <Link
            to="/packages"
            className="self-start rounded-full bg-ocean-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 hover:bg-ocean-800 sm:self-auto"
          >
            Book New Journey
          </Link>
        </div>

        {confirmedTrips.length === 0 ? (
          <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-10 text-center shadow-card">
            <CalendarCheck className="mx-auto h-9 w-9 text-gold-600" />
            <h3 className="mt-3 font-editorial text-2xl text-ocean-950">No confirmed trips yet</h3>
            <p className="mt-1 text-xs text-ink-500">
              Once payment is verified, your confirmed itineraries and payment receipts appear here.
            </p>
            <Link
              to="/packages"
              className="mt-5 inline-block rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50"
            >
              Browse Packages
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {confirmedTrips.map((bk) => {
              const canCancel = isCancellationAllowedByPolicy(bk);
              const confirmationDate = bk.confirmedAt || bk.updatedAt || bk.createdAt;
              return (
                <article
                  key={bk._id}
                  className="flex flex-col justify-between gap-5 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card lg:flex-row lg:items-center"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold tracking-wider text-ocean-900">ID: {bk.bookingCode}</span>
                      <span className="rounded-full bg-ocean-900 px-3 py-0.5 text-[11px] font-semibold text-ivory-50">
                        {bk.status}
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-[11px] font-semibold text-emerald-800">
                        {bk.paymentStatus} ({bk.paymentMode})
                      </span>
                    </div>

                    <h3 className="font-editorial text-2xl font-semibold text-ocean-950">
                      {bk.package?.title || bk.destinationName}
                    </h3>

                    <div className="grid gap-x-6 gap-y-1.5 text-xs text-ink-600 sm:grid-cols-2 lg:grid-cols-3">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-gold-600" />
                        <span><strong>Destination:</strong> {bk.destinationName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-gold-600" />
                        <span><strong>Travel Date:</strong> {bk.departureDate}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-gold-600" />
                        <span><strong>Travellers:</strong> {bk.travelersCount}</span>
                      </span>
                      <span>
                        <strong>Payment Status:</strong> {bk.paymentStatus}
                      </span>
                      <span>
                        <strong>Confirmed On:</strong> {formatDateTime(confirmationDate)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <div className="mr-2 text-left lg:text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Amount Paid</p>
                      <p className="font-editorial text-2xl font-semibold text-ocean-950">
                        {formatCurrency(bk.pricing?.totalAmount || 0)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalView({ type: 'details', booking: bk })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
                    >
                      <Eye className="h-3.5 w-3.5" /> Booking Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalView({ type: 'receipt', booking: bk })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
                    >
                      <FileText className="h-3.5 w-3.5" /> Payment Receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalView({ type: 'travellers', booking: bk })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
                    >
                      <Users className="h-3.5 w-3.5" /> Traveller Details
                    </button>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => onRequestCancel?.(bk)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-300 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-red-700 hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel Booking
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SAVED BOOKING DEMO PAYMENT MODAL */}
      <Modal
        isOpen={Boolean(demoPayModal)}
        onClose={() => setDemoPayModal(null)}
        subtitle="DEMO MODE · Saved Booking Payment"
        title="Complete Saved Booking Payment"
      >
        {demoPayModal && (
          <div className="space-y-5 text-sm text-ink-700">
            <div className="rounded-2xl border border-gold-500/40 bg-sand-100 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ocean-900">
                <ShieldCheck className="h-4 w-4 text-gold-600" /> DEMO MODE Active
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-600">
                Continuing payment for your saved reservation without re-entering traveler details. No real INR is charged.
              </p>
            </div>
            <div className="space-y-2 rounded-2xl bg-ivory-50 p-4 text-xs">
              <p><strong>Package:</strong> {demoPayModal.booking.package?.title || demoPayModal.booking.destinationName}</p>
              <p><strong>Booking Reference:</strong> {demoPayModal.booking.bookingCode}</p>
              <p><strong>Order ID:</strong> {demoPayModal.order.orderId}</p>
              <p><strong>Amount Payable:</strong> {formatCurrency(demoPayModal.booking.pricing?.totalAmount || 0)}</p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDemoPayModal(null)}
                className="rounded-full border border-ink-900/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-700"
              >
                Later
              </button>
              <button
                type="button"
                disabled={payingId === demoPayModal.booking._id}
                onClick={handleAuthorizeDemoPayment}
                className="inline-flex items-center gap-2 rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 hover:bg-ocean-800"
              >
                <Lock className="h-3.5 w-3.5" />
                {payingId === demoPayModal.booking._id ? 'Verifying...' : 'Authorize Demo Payment'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* DETAILS / PAYMENT RECEIPT / TRAVELLER DETAILS MODAL */}
      <Modal
        isOpen={Boolean(modalView.booking)}
        onClose={() => setModalView({ type: null, booking: null })}
        subtitle={modalView.booking?.bookingCode}
        title={
          modalView.type === 'receipt'
            ? 'Payment Receipt'
            : modalView.type === 'travellers'
            ? 'Traveller Details'
            : 'Booking Details'
        }
      >
        {modalView.booking && modalView.type === 'details' && (
          <div className="space-y-4 text-sm text-ink-700">
            <div className="rounded-2xl bg-sand-100/70 p-4">
              <p className="font-editorial text-2xl font-semibold text-ocean-950">
                {modalView.booking.package?.title || modalView.booking.destinationName}
              </p>
              <p className="mt-1 text-xs text-ink-600">
                {modalView.booking.destinationName} · Travel Date: {modalView.booking.departureDate} · {modalView.booking.travelersCount} Travellers
              </p>
            </div>
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-2xl border border-ink-900/10 p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Booking Status</p>
                <p className="mt-1 font-semibold text-ocean-950">{modalView.booking.status}</p>
                <p className="mt-1 text-ink-500">Booked: {formatDateTime(modalView.booking.createdAt)}</p>
                {modalView.booking.status === 'Pending' && (
                  <p className="text-ink-500">Expires: {formatDateTime(getBookingExpiryDate(modalView.booking))}</p>
                )}
              </div>
              <div className="rounded-2xl border border-ink-900/10 p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Payment Summary</p>
                <p className="mt-1 font-semibold text-ocean-950">
                  {modalView.booking.paymentStatus} ({modalView.booking.paymentMode || 'Demo'})
                </p>
                <p className="mt-1 text-base font-semibold text-ocean-950">
                  {formatCurrency(modalView.booking.pricing?.totalAmount || 0)}
                </p>
              </div>
            </div>
            {modalView.booking.package?.cancellationPolicy && (
              <p className="rounded-2xl border border-ink-900/10 bg-ivory-50 p-3 text-xs text-ink-600">
                <strong>Policy:</strong> {modalView.booking.package.cancellationPolicy}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-3 pt-1">
              <Link
                to={`/bookings/${modalView.booking.bookingCode}`}
                className="rounded-full border border-ocean-900/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
              >
                Full Itinerary Page
              </Link>
              <button
                type="button"
                onClick={() => setModalView({ type: null, booking: null })}
                className="rounded-full bg-ocean-900 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ivory-50"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {modalView.booking && modalView.type === 'receipt' && (
          <div className="space-y-4 text-sm text-ink-700">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
              <p className="font-semibold uppercase tracking-wider text-emerald-800">
                Verified Payment Receipt · {modalView.booking.bookingCode}
              </p>
              <p className="mt-1 text-emerald-900">
                Confirmed on {formatDateTime(modalView.booking.confirmedAt || modalView.booking.updatedAt || modalView.booking.createdAt)}
              </p>
            </div>
            <div className="space-y-1.5 rounded-2xl bg-sand-100/70 p-4 text-xs">
              <p><strong>Payment Mode:</strong> {modalView.booking.paymentMode || 'Demo'}</p>
              <p><strong>Order Reference:</strong> {modalView.booking.razorpayOrderId || '—'}</p>
              <p><strong>Transaction ID:</strong> {modalView.booking.razorpayPaymentId || '—'}</p>
              <p><strong>Payment Status:</strong> {modalView.booking.paymentStatus}</p>
            </div>
            <div className="space-y-2 rounded-2xl border border-ink-900/10 p-4 text-xs">
              <div className="flex justify-between">
                <span>Package Subtotal</span>
                <span>{formatCurrency(modalView.booking.pricing?.subtotal || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Concierge &amp; Taxes</span>
                <span>{formatCurrency(modalView.booking.pricing?.conciergeFee || 0)}</span>
              </div>
              {modalView.booking.pricing?.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({modalView.booking.couponCode})</span>
                  <span>-{formatCurrency(modalView.booking.pricing.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-ink-900/10 pt-2 text-base font-semibold text-ocean-950">
                <span>Amount Paid</span>
                <span>{formatCurrency(modalView.booking.pricing?.totalAmount || 0)}</span>
              </div>
            </div>
          </div>
        )}

        {modalView.booking && modalView.type === 'travellers' && (
          <div className="space-y-4 text-sm text-ink-700">
            <div className="rounded-2xl border border-ink-900/10 p-4 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Lead Concierge Contact</p>
              <p className="mt-1 text-sm font-semibold text-ocean-950">{modalView.booking.leadContact?.name || '—'}</p>
              <p className="text-ink-600">{modalView.booking.leadContact?.email || '—'}</p>
              {modalView.booking.leadContact?.phone && <p className="text-ink-600">{modalView.booking.leadContact.phone}</p>}
              {modalView.booking.leadContact?.specialRequests && (
                <p className="mt-2 italic text-ink-500">Requests: {modalView.booking.leadContact.specialRequests}</p>
              )}
            </div>
            <div className="rounded-2xl bg-sand-100/70 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                Traveller Roster ({(modalView.booking.travelersInfo || []).length || modalView.booking.travelersCount})
              </p>
              <ul className="mt-2.5 space-y-2 text-xs">
                {(modalView.booking.travelersInfo || []).map((t, i) => (
                  <li key={`${t.fullName}-${i}`} className="flex items-center justify-between rounded-xl bg-ivory-50 px-3.5 py-2">
                    <span className="font-semibold text-ocean-950">{i + 1}. {t.fullName}</span>
                    <span className="text-ink-500">{t.age ? `${t.age} yrs` : 'Adult'}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
