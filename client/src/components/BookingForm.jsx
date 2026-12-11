import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ShieldCheck, Tag, Users } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { validateCouponCode } from '../services/bookingService';

export default function BookingForm({ pkg }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [departureDate, setDepartureDate] = useState(pkg.availableDates?.[0] || '2027-03-15');
  const [travelers, setTravelers] = useState(2);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const maxGuests = pkg.maxTravelers || 6;

  const pricing = useMemo(() => {
    const subtotal = pkg.price * travelers;
    const conciergeFee = Math.round(subtotal * 0.05);
    const discount = appliedCoupon?.discountAmount || 0;
    const total = Math.max(0, subtotal + conciergeFee - discount);
    return { subtotal, conciergeFee, discount, total };
  }, [pkg.price, travelers, appliedCoupon]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const result = await validateCouponCode({
        code: couponInput,
        orderAmount: pkg.price * travelers,
        isDemo: !user || Boolean(user?.isDemoSession),
      });
      setAppliedCoupon(result);
      showToast({
        type: 'success',
        title: `Applied ${result.code}`,
        description: `${result.description} (-${formatCurrency(result.discountAmount)})`,
      });
    } catch (err) {
      showToast({ type: 'error', title: 'Coupon invalid', description: err.message });
    }
  };

  const handleProceed = (event) => {
    event.preventDefault();
    navigate(`/checkout/${pkg.slug}`, {
      state: { departureDate, travelersCount: travelers, couponCode: appliedCoupon?.code || '', appliedCoupon },
    });
  };

  return (
    <form onSubmit={handleProceed} className="sticky top-24 rounded-3xl border border-gold-400/25 bg-ocean-950 p-7 text-ivory-100 shadow-editorial">
      <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-300">{pkg.badge}</span>
          <p className="mt-1 font-editorial text-4xl font-semibold text-white">
            {formatCurrency(pkg.price)}
            <span className="font-sans text-xs font-normal text-ivory-200/70"> / guest</span>
          </p>
        </div>
        <span className="rounded-full border border-gold-400/30 bg-white/5 px-3 py-1 text-[11px] text-gold-300">Max {maxGuests} guests</span>
      </div>

      <div className="mt-5">
        <label htmlFor="booking-date" className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory-200/75">
          <Calendar className="h-3.5 w-3.5 text-gold-300" />
          Departure Date
        </label>
        <select
          id="booking-date"
          value={departureDate}
          onChange={(e) => setDepartureDate(e.target.value)}
          className="mt-2 w-full rounded-2xl border border-white/15 bg-ocean-900 px-4 py-3 text-sm text-white focus:border-gold-400 focus:outline-none"
        >
          {(pkg.availableDates?.length ? pkg.availableDates : ['2027-03-15', '2027-04-20']).map((date) => (
            <option key={date} value={date} className="bg-ocean-950">
              {new Date(date).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' })}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory-200/75">
          <Users className="h-3.5 w-3.5 text-gold-300" />
          Travelers
        </span>
        <div className="mt-2 flex items-center justify-between rounded-2xl border border-white/15 bg-ocean-900 px-4 py-2.5">
          <button type="button" onClick={() => setTravelers((n) => Math.max(1, n - 1))} aria-label="Decrease travelers" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-lg text-ivory-100 hover:bg-white/10">-</button>
          <span className="text-sm font-semibold text-white">{travelers} {travelers === 1 ? 'Guest' : 'Guests'}</span>
          <button type="button" onClick={() => setTravelers((n) => Math.min(maxGuests, n + 1))} aria-label="Increase travelers" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-lg text-ivory-100 hover:bg-white/10">+</button>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="booking-coupon" className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory-200/75">
          <Tag className="h-3.5 w-3.5 text-gold-300" />
          Coupon Code
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="booking-coupon"
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value)}
            placeholder="TRAVELEASE10 / LUXURY15000"
            className="w-full rounded-2xl border border-white/15 bg-ocean-900 px-3.5 py-2.5 text-xs uppercase tracking-wider text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
          />
          <button type="button" onClick={handleApplyCoupon} className="rounded-2xl border border-gold-400/40 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-gold-300 transition hover:bg-gold-400 hover:text-ocean-950">
            Apply
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs text-ivory-200/80">
        <div className="flex justify-between">
          <span>{formatCurrency(pkg.price)} × {travelers} {travelers === 1 ? 'guest' : 'guests'}</span>
          <span>{formatCurrency(pricing.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Concierge &amp; GST / Taxes (5%)</span>
          <span>{formatCurrency(pricing.conciergeFee)}</span>
        </div>
        {pricing.discount > 0 && (
          <div className="flex justify-between text-gold-300">
            <span>Coupon ({appliedCoupon.code})</span>
            <span>-{formatCurrency(pricing.discount)}</span>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-white/15 pt-3 text-base font-semibold text-white">
          <span>Estimated Total</span>
          <span className="font-editorial text-2xl text-gold-300">{formatCurrency(pricing.total)}</span>
        </div>
      </div>

      <button type="submit" className="mt-6 w-full rounded-full bg-gold-400 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ocean-950 transition hover:bg-gold-300">
        Proceed to Booking
      </button>

      <p className="mt-4 flex items-center gap-2 text-[11px] leading-relaxed text-ivory-200/65">
        <ShieldCheck className="h-4 w-4 shrink-0 text-gold-400" />
        {pkg.cancellationPolicy}
      </p>
    </form>
  );
}
