import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, CreditCard, MapPin, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchBookingByCode } from '../services/bookingService';
import { formatCurrency } from '../utils/formatters';
import Loader from '../components/Loader';

export default function BookingConfirmationPage() {
  const { code } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchBookingByCode(code, { isDemo: Boolean(user?.isDemoSession) })
      .then((res) => { if (active) setBooking(res); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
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

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container max-w-3xl">
        <div className="rounded-3xl border border-gold-400/30 bg-ivory-50 p-8 shadow-editorial sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-900/10 pb-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-9 w-9 text-ocean-700" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">Reservation Confirmed</p>
                <h1 className="font-editorial text-3xl font-semibold text-ocean-950 sm:text-4xl">{booking.bookingCode}</h1>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-ocean-900 px-3.5 py-1.5 text-xs font-semibold text-ivory-50">Status: {booking.status}</span>
              <span className="rounded-full bg-sand-100 px-3.5 py-1.5 text-xs font-semibold text-ocean-950">Payment: {booking.paymentStatus} ({booking.paymentMode})</span>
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
                  <span>Total Paid</span>
                  <span>{formatCurrency(booking.pricing.totalAmount)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <Link to="/dashboard" className="rounded-full bg-ocean-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50 hover:bg-ocean-800">View All Trips in Dashboard</Link>
              <Link to="/packages" className="rounded-full border border-ink-900/15 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 hover:bg-sand-100">Explore More Packages</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
