import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Printer,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchBookingByCode } from '../services/bookingService';
import { formatCurrency } from '../utils/formatters';
import Loader from '../components/Loader';
import DigitalTicketCard from '../components/DigitalTicketCard';

function getPaymentBadge(status) {
  const s = String(status || 'Pending').toUpperCase();
  if (s === 'PAID' || s === 'SUCCESS') return { label: 'SUCCESS', classes: 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30' };
  if (s === 'FAILED') return { label: 'FAILED', classes: 'bg-red-500/15 text-red-700 border-red-500/30' };
  if (s === 'REFUNDED') return { label: 'REFUNDED', classes: 'bg-slate-500/15 text-slate-700 border-slate-400/35' };
  return { label: 'PENDING', classes: 'bg-amber-500/15 text-amber-800 border-amber-500/30' };
}

export default function BookingConfirmationPage() {
  const { code } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const initialFromState =
    location.state?.booking?.bookingCode?.toUpperCase() === String(code || '').toUpperCase()
      ? location.state.booking
      : null;

  const [booking, setBooking] = useState(initialFromState);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!initialFromState);

  useEffect(() => {
    let active = true;
    fetchBookingByCode(code, { isDemo: Boolean(user?.isDemoSession) })
      .then((res) => {
        if (active) {
          setBooking(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active && !initialFromState) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [code, user?.isDemoSession]);

  if (loading) return <Loader label="Loading your booking confirmation..." />;
  if (error || !booking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory-100 px-4 pt-24 text-center">
        <h1 className="font-editorial text-4xl text-ocean-950">Booking Not Found</h1>
        <p className="mt-2 text-sm text-ink-500">{error || 'Unable to locate booking.'}</p>
        <Link to="/dashboard" className="mt-6 rounded-full bg-ocean-900 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ivory-50">Go to Dashboard</Link>
      </div>
    );
  }

  const isConfirmed =
    (booking.status === 'Confirmed' || booking.status === 'Completed') &&
    booking.paymentStatus === 'Paid';
  const isCancelled = booking.status === 'Cancelled';

  const headerMeta = isCancelled
    ? {
        eyebrow: 'Reservation Cancelled',
        eyebrowClass: 'text-red-700',
        icon: <AlertTriangle className="h-9 w-9 text-red-600" />,
      }
    : isConfirmed
    ? {
        eyebrow: 'Reservation Confirmed',
        eyebrowClass: 'text-gold-600',
        icon: <CheckCircle2 className="h-9 w-9 text-ocean-700" />,
      }
    : {
        eyebrow: 'Payment Required',
        eyebrowClass: 'text-amber-700',
        icon: <Clock className="h-9 w-9 text-amber-600" />,
      };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container max-w-4xl space-y-8">
        <div className="rounded-3xl border border-gold-400/30 bg-ivory-50 p-8 shadow-editorial sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-900/10 pb-6">
            <div className="flex items-center gap-3">
              {headerMeta.icon}
              <div>
                <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${headerMeta.eyebrowClass}`}>
                  {headerMeta.eyebrow}
                </p>
                <h1 className="font-editorial text-3xl font-semibold text-ocean-950 sm:text-4xl">{booking.bookingCode}</h1>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-ocean-900 px-3.5 py-1.5 text-xs font-semibold text-ivory-50">
                Status: {booking.status}
              </span>
              {(() => {
                const payBadge = getPaymentBadge(booking.paymentStatus);
                const mode = String(booking.paymentMode || 'Demo').toUpperCase() === 'RAZORPAY' ? 'LIVE' : 'DEMO';
                return (
                  <span className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${payBadge.classes}`}>
                    Payment: {payBadge.label} · {mode}
                  </span>
                );
              })()}
            </div>
          </div>

          <div className="mt-6 space-y-6">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">{booking.package?.title || 'Curated TravelEase Package'}</h2>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-500">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-gold-600" />{booking.destinationName}</span>
                <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-gold-600" />Departure: {booking.departureDate}</span>
                <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-gold-600" />{booking.travelersCount} Travelers</span>
              </div>
              {booking.razorpayPaymentId && (
                <p className="mt-2 text-xs text-ink-500">
                  Transaction ID: <span className="font-mono font-semibold text-ocean-950">{booking.razorpayPaymentId}</span>
                </p>
              )}
              {booking.ticketId && isConfirmed && (
                <p className="mt-1 text-xs text-ink-500">
                  Digital Ticket ID: <span className="font-mono font-semibold text-ocean-950">{booking.ticketId}</span>
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-sand-100/70 p-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950">Traveler Roster</h3>
              <ul className="mt-3 space-y-1.5 text-sm text-ink-700">
                {(booking.travelersInfo || []).map((t, i) => <li key={i}>{i + 1}. {t.fullName} {t.age ? `(${t.age} yrs)` : ''}</li>)}
              </ul>
            </div>

            <div className="rounded-2xl border border-ink-900/10 p-5 text-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950"><CreditCard className="h-4 w-4 text-gold-600" /> Payment Summary</div>
              <div className="mt-3 space-y-2 text-xs text-ink-600">
                <div className="flex justify-between"><span>Package Subtotal</span><span>{formatCurrency(booking.pricing.subtotal)}</span></div>
                <div className="flex justify-between"><span>Concierge &amp; GST / Taxes</span><span>{formatCurrency(booking.pricing.conciergeFee)}</span></div>
                {booking.pricing.discountAmount > 0 && <div className="flex justify-between text-ocean-700"><span>Discount ({booking.couponCode})</span><span>-{formatCurrency(booking.pricing.discountAmount)}</span></div>}
                <div className="flex justify-between border-t border-ink-900/10 pt-2 text-base font-semibold text-ocean-950">
                  <span>{isConfirmed ? 'Total Paid' : 'Total Payable'}</span>
                  <span>{formatCurrency(booking.pricing.totalAmount)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full border border-ocean-900/20 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 hover:bg-sand-100"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Download Receipt
              </button>
              <Link to="/dashboard?tab=bookings" className="rounded-full bg-ocean-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50 hover:bg-ocean-800">View All Trips in Dashboard</Link>
              <Link to="/packages" className="rounded-full border border-ink-900/15 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 hover:bg-sand-100">Explore More Packages</Link>
            </div>
          </div>
        </div>

        {/* Scannable QR Digital Travel Ticket (generated only for Confirmed & Paid bookings) */}
        <DigitalTicketCard booking={booking} />
      </div>
    </div>
  );
}
