import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, CreditCard, Lock, ShieldCheck, Tag, Users } from 'lucide-react';
import { PACKAGES } from '../data/catalogData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import {
  createBookingRecord,
  createPaymentOrder,
  fetchMyBookings,
  updateBookingRecord,
  validateCouponCode,
  verifyBookingPayment,
} from '../services/bookingService';
import { fetchPackageBySlug } from '../services/catalogService';
import { trackUserActivity } from '../services/activityService';
import EditorialImage from '../components/EditorialImage';
import DemoPaymentModal from '../components/DemoPaymentModal';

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

export default function CheckoutPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const initialPkg = PACKAGES.find((p) => p.slug === slug) || PACKAGES[0];
  const [pkg, setPkg] = useState(initialPkg);
  const prefill = location.state || {};
  const savedBookingIdParam = searchParams.get('bookingId');
  const [restoredBooking, setRestoredBooking] = useState(prefill.savedBooking || null);
  const isDemo = Boolean(user?.isDemoSession);

  useEffect(() => {
    let mounted = true;
    fetchPackageBySlug(slug).then(({ item }) => {
      if (mounted && item) setPkg(item);
    });
    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!savedBookingIdParam || restoredBooking) return;
    let mounted = true;
    fetchMyBookings({ isDemo })
      .then((list) => {
        if (!mounted) return;
        const found = list.find((b) => b._id === savedBookingIdParam);
        if (found) setRestoredBooking(found);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [savedBookingIdParam, restoredBooking, isDemo]);

  const pkgDestination =
    pkg?.destinationName ||
    (typeof pkg?.destination === 'object'
      ? `${pkg.destination?.name || ''}${pkg.destination?.country ? `, ${pkg.destination.country}` : ''}`
      : pkg?.destination) ||
    'Curated Destination';

  useEffect(() => {
    if (!pkg) return;
    trackUserActivity({
      type: 'booking_started',
      targetType: 'package',
      targetId: pkg._id || pkg.id,
      targetSlug: pkg.slug,
      targetName: pkg.title,
      metadata: {
        stage: 'checkout_opened',
        destination: pkgDestination,
        destinationSlug: pkg.destinationSlug,
        image: pkg.image,
        price: pkg.price,
      },
      user,
    });
  }, [pkg?.slug, user, pkgDestination, pkg?.image, pkg?.destinationSlug, pkg?.price, pkg?._id, pkg?.id, pkg?.title]);

  const [departureDate, setDepartureDate] = useState(
    prefill.savedBooking?.departureDate ||
      prefill.departureDate ||
      pkg.availableDates?.[0] ||
      '2027-03-15'
  );
  const [travelersCount, setTravelersCount] = useState(
    prefill.savedBooking?.travelersCount || prefill.travelersCount || 2
  );
  const [travelersInfo, setTravelersInfo] = useState(() => {
    if (prefill.savedBooking?.travelersInfo?.length) {
      return prefill.savedBooking.travelersInfo.map((t) => ({
        fullName: t.fullName || '',
        age: t.age ?? '',
      }));
    }
    return Array.from({ length: prefill.travelersCount || 2 }).map((_, i) => ({
      fullName: i === 0 ? user?.name || '' : '',
      age: '',
    }));
  });
  const [leadContact, setLeadContact] = useState({
    name: prefill.savedBooking?.leadContact?.name || user?.name || '',
    email: prefill.savedBooking?.leadContact?.email || user?.email || '',
    phone: prefill.savedBooking?.leadContact?.phone || user?.phone || '+91 98201 44510',
    specialRequests: prefill.savedBooking?.leadContact?.specialRequests || '',
  });
  const [couponInput, setCouponInput] = useState(
    prefill.savedBooking?.couponCode || prefill.couponCode || ''
  );
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    if (prefill.savedBooking?.couponCode) {
      return {
        code: prefill.savedBooking.couponCode,
        discountAmount: prefill.savedBooking.pricing?.discountAmount || 0,
      };
    }
    return prefill.appliedCoupon || null;
  });
  const [savingLater, setSavingLater] = useState(false);

  useEffect(() => {
    if (!restoredBooking) return;
    setDepartureDate(restoredBooking.departureDate || pkg.availableDates?.[0] || '2027-03-15');
    setTravelersCount(restoredBooking.travelersCount || 2);
    if (Array.isArray(restoredBooking.travelersInfo) && restoredBooking.travelersInfo.length > 0) {
      setTravelersInfo(
        restoredBooking.travelersInfo.map((t) => ({ fullName: t.fullName || '', age: t.age ?? '' }))
      );
    }
    if (restoredBooking.leadContact) {
      setLeadContact({
        name: restoredBooking.leadContact.name || user?.name || '',
        email: restoredBooking.leadContact.email || user?.email || '',
        phone: restoredBooking.leadContact.phone || user?.phone || '+91 98201 44510',
        specialRequests: restoredBooking.leadContact.specialRequests || '',
      });
    }
    if (restoredBooking.couponCode) {
      setCouponInput(restoredBooking.couponCode);
      setAppliedCoupon({
        code: restoredBooking.couponCode,
        discountAmount: restoredBooking.pricing?.discountAmount || 0,
      });
    }
  }, [restoredBooking, pkg.availableDates, user?.name, user?.email, user?.phone]);
  const [processing, setProcessing] = useState(false);
  const [payingDemo, setPayingDemo] = useState(false);
  const [demoModal, setDemoModal] = useState(null);
  const paymentSubmitLockRef = useRef(false);

  useEffect(() => {
    if (!prefill.savedBooking?.departureDate && !prefill.departureDate && pkg?.availableDates?.length) {
      setDepartureDate((prev) =>
        pkg.availableDates.includes(prev) ? prev : pkg.availableDates[0]
      );
    }
  }, [pkg?.slug, pkg?.availableDates, prefill.savedBooking?.departureDate, prefill.departureDate]);

  const handleTravelerCountChange = (nextCount) => {
    const bounded = Math.max(1, Math.min(pkg.maxTravelers || 6, nextCount));
    setTravelersCount(bounded);
    setTravelersInfo((prev) =>
      bounded > prev.length
        ? [...prev, ...Array.from({ length: bounded - prev.length }).map(() => ({ fullName: '', age: '' }))]
        : prev.slice(0, bounded)
    );
  };

  const pricing = useMemo(() => {
    const subtotal = pkg.price * travelersCount;
    const conciergeFee = Math.round(subtotal * 0.05);
    const discountAmount = appliedCoupon?.discountAmount || 0;
    const totalAmount = Math.max(0, subtotal + conciergeFee - discountAmount);
    return { subtotal, conciergeFee, discountAmount, totalAmount };
  }, [pkg.price, travelersCount, appliedCoupon]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await validateCouponCode({ code: couponInput, orderAmount: pricing.subtotal, isDemo });
      setAppliedCoupon(res);
      showToast({ type: 'success', title: `Coupon ${res.code} applied`, description: `Saved ${formatCurrency(res.discountAmount)}` });
    } catch (err) {
      showToast({ type: 'error', title: 'Invalid coupon', description: err.message });
    }
  };

  const buildBookingPayload = (saveForLater = false) => ({
    packageId: pkg._id || pkg.slug,
    departureDate,
    travelersCount,
    travelersInfo: travelersInfo.map((t) => ({
      fullName: t.fullName.trim(),
      age: t.age ? Number(t.age) : undefined,
    })),
    leadContact,
    couponCode: appliedCoupon?.code || null,
    saveForLater,
  });

  const validateCheckoutFields = () => {
    if (leadContact.name.trim().length < 2 || !leadContact.email.trim() || leadContact.phone.trim().length < 5) {
      showToast({
        type: 'error',
        title: 'Lead contact required',
        description: 'Please provide your name, email address, and phone number.',
      });
      return false;
    }
    if (travelersInfo.some((t) => t.fullName.trim().length < 2)) {
      showToast({
        type: 'error',
        title: 'Traveler names required',
        description: 'Enter the full name for each traveler.',
      });
      return false;
    }
    return true;
  };

  const handleSaveForLater = async () => {
    if (!validateCheckoutFields()) return;
    setSavingLater(true);
    try {
      const payload = buildBookingPayload(true);
      if (restoredBooking?._id) {
        await updateBookingRecord(restoredBooking._id, payload, { isDemo, pkg });
      } else {
        await createBookingRecord(payload, { isDemo, pkg });
      }
      showToast({
        type: 'success',
        title: 'Booking Saved for Later',
        description: 'Your journey has been saved! You can complete your payment later from My Saved Bookings.',
      });
      navigate('/dashboard?tab=bookings', { replace: true });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not save booking', description: err.message });
    } finally {
      setSavingLater(false);
    }
  };

  const handleConfirmAndPay = async (event) => {
    event.preventDefault();
    if (processing || savingLater) return;
    if (!validateCheckoutFields()) return;

    setProcessing(true);
    try {
      const payload = buildBookingPayload(false);
      let booking;
      if (restoredBooking?._id) {
        booking = await updateBookingRecord(restoredBooking._id, payload, { isDemo, pkg });
      } else {
        booking = await createBookingRecord(payload, { isDemo, pkg });
        setRestoredBooking(booking);
      }

      const order = await createPaymentOrder(booking._id, { isDemo });
      const activeBooking = order.pricing ? { ...booking, pricing: order.pricing } : booking;

      if (order.priceChanged) {
        showToast({
          type: 'info',
          title: 'Package Price Updated',
          description: `Total updated from ${formatCurrency(order.previousTotal)} to ${formatCurrency(order.updatedTotal)} based on current package rate.`,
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
          description: `${pkg.title} (${activeBooking.bookingCode})`,
          order_id: order.orderId,
          prefill: { name: leadContact.name, email: leadContact.email, contact: leadContact.phone },
          theme: { color: '#0B2B26' },
          handler: async (response) => {
            try {
              const verified = await verifyBookingPayment(
                {
                  bookingId: activeBooking._id,
                  mode: 'Razorpay',
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                },
                { isDemo }
              );
              showToast({ type: 'success', title: 'Payment Verified & Booking Confirmed', description: `Reference ${verified.bookingCode}` });
              navigate(`/bookings/${verified.bookingCode}`, { replace: true, state: { booking: verified } });
            } catch (verifyErr) {
              showToast({ type: 'error', title: 'Payment verification failed', description: verifyErr.message });
            }
          },
        });
        rzp.open();
        return;
      }

      setDemoModal({ booking: activeBooking, order });
    } catch (err) {
      showToast({ type: 'error', title: 'Checkout error', description: err.message });
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateDemoOutcome = async ({ method, outcome }) => {
    if (!demoModal || paymentSubmitLockRef.current) return;
    paymentSubmitLockRef.current = true;
    setPayingDemo(true);
    try {
      const result = await verifyBookingPayment(
        {
          bookingId: demoModal.booking._id,
          mode: 'Demo',
          method,
          outcome,
        },
        { isDemo }
      );
      setDemoModal(null);
      if (outcome === 'SUCCESS') {
        showToast({
          type: 'success',
          title: 'Demo Booking Confirmed',
          description: `Reference ${result.bookingCode} (${result.razorpayPaymentId || 'DEMO'})`,
        });
        navigate(`/bookings/${result.bookingCode}`, { replace: true, state: { booking: result } });
      } else if (outcome === 'FAILED') {
        showToast({
          type: 'error',
          title: 'Simulated Demo Payment Failed',
          description: 'Booking kept in Trips & Bookings so you can retry payment anytime.',
        });
        navigate('/dashboard?tab=bookings', { replace: true });
      } else {
        showToast({
          type: 'info',
          title: 'Demo Payment Marked Pending',
          description: 'You can check payment status or complete payment from your Dashboard.',
        });
        navigate('/dashboard?tab=bookings', { replace: true });
      }
    } catch (err) {
      showToast({ type: 'error', title: 'Verification failed', description: err.message });
    } finally {
      paymentSubmitLockRef.current = false;
      setPayingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container">
        <Link to={`/packages/${pkg.slug}`} className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-800 hover:text-gold-600">
          <ArrowLeft className="h-4 w-4" /> Back to Package
        </Link>

        <div className="mt-4">
          <span className="te-eyebrow">Secure Reservation</span>
          <h1 className="mt-2 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
            Complete Your <span className="italic text-ocean-700">Booking</span>
          </h1>
        </div>

        <form onSubmit={handleConfirmAndPay} className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <section className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">1. Departure &amp; Group Size</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-date" className="block text-xs font-semibold text-ink-700">Departure Date</label>
                  <select id="chk-date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none">
                    {(pkg.availableDates?.length ? pkg.availableDates : ['2027-03-15']).map((d) => (
                      <option key={d} value={d}>{new Date(d).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' })}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-ink-700">Number of Travelers</span>
                  <div className="mt-1.5 flex items-center justify-between rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2">
                    <button type="button" onClick={() => handleTravelerCountChange(travelersCount - 1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-ink-900/15 text-base">-</button>
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-ocean-950"><Users className="h-4 w-4 text-gold-600" />{travelersCount} {travelersCount === 1 ? 'Guest' : 'Guests'}</span>
                    <button type="button" onClick={() => handleTravelerCountChange(travelersCount + 1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-ink-900/15 text-base">+</button>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">2. Lead Concierge Contact</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="lead-name" className="block text-xs font-semibold text-ink-700">Full Name</label>
                  <input id="lead-name" type="text" required value={leadContact.name} onChange={(e) => setLeadContact({ ...leadContact, name: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none" />
                </div>
                <div>
                  <label htmlFor="lead-email" className="block text-xs font-semibold text-ink-700">Email Address</label>
                  <input id="lead-email" type="email" required value={leadContact.email} onChange={(e) => setLeadContact({ ...leadContact, email: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none" />
                </div>
                <div>
                  <label htmlFor="lead-phone" className="block text-xs font-semibold text-ink-700">Phone / WhatsApp</label>
                  <input id="lead-phone" type="text" required value={leadContact.phone} onChange={(e) => setLeadContact({ ...leadContact, phone: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none" />
                </div>
                <div>
                  <label htmlFor="lead-req" className="block text-xs font-semibold text-ink-700">Special Requests</label>
                  <input id="lead-req" type="text" value={leadContact.specialRequests} onChange={(e) => setLeadContact({ ...leadContact, specialRequests: e.target.value })} placeholder="Dietary notes, suite preference..." className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none" />
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">3. Traveler Roster</h2>
              <div className="mt-5 space-y-4">
                {travelersInfo.map((traveler, idx) => (
                  <div key={idx} className="grid gap-3 rounded-2xl border border-ink-900/10 bg-sand-100/60 p-4 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-600">Traveler {idx + 1} Full Name</label>
                      <input
                        type="text"
                        required
                        value={traveler.fullName}
                        onChange={(e) => {
                          const next = [...travelersInfo];
                          next[idx] = { ...next[idx], fullName: e.target.value };
                          setTravelersInfo(next);
                        }}
                        placeholder="As printed on passport"
                        className="mt-1 w-full rounded-xl border border-ink-900/10 bg-ivory-50 px-3.5 py-2.5 text-sm focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-600">Age (Optional)</label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={traveler.age}
                        onChange={(e) => {
                          const next = [...travelersInfo];
                          next[idx] = { ...next[idx], age: e.target.value };
                          setTravelersInfo(next);
                        }}
                        placeholder="30"
                        className="mt-1 w-full rounded-xl border border-ink-900/10 bg-ivory-50 px-3.5 py-2.5 text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl bg-ocean-950 p-7 text-ivory-100 shadow-editorial">
              <div className="flex items-center gap-3 border-b border-white/10 pb-5">
                <EditorialImage src={pkg.image} alt={pkg.title} wrapperClassName="h-16 w-16 shrink-0 rounded-2xl" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">{pkgDestination}</p>
                  <h3 className="font-editorial text-xl font-semibold text-white">{pkg.title}</h3>
                  <p className="text-xs text-ivory-200/70">{pkg.duration}</p>
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-2xl border border-white/15 bg-ocean-900 px-3 py-2">
                  <Tag className="h-3.5 w-3.5 text-gold-300" />
                  <input type="text" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="TRAVELEASE10" className="w-full bg-transparent text-xs uppercase text-white placeholder:text-ivory-200/40 focus:outline-none" />
                </div>
                <button type="button" onClick={handleApplyCoupon} className="rounded-2xl border border-gold-400/40 px-4 text-xs font-semibold uppercase tracking-wider text-gold-300 hover:bg-gold-400 hover:text-ocean-950">Apply</button>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs text-ivory-200/80">
                <div className="flex justify-between"><span>{formatCurrency(pkg.price)} × {travelersCount} guests</span><span>{formatCurrency(pricing.subtotal)}</span></div>
                <div className="flex justify-between"><span>Concierge &amp; GST / Taxes (5%)</span><span>{formatCurrency(pricing.conciergeFee)}</span></div>
                {pricing.discountAmount > 0 && <div className="flex justify-between text-gold-300"><span>Coupon ({appliedCoupon.code})</span><span>-{formatCurrency(pricing.discountAmount)}</span></div>}
                <div className="flex items-baseline justify-between border-t border-white/15 pt-3 text-base font-semibold text-white">
                  <span>Total Due</span>
                  <span className="font-editorial text-3xl text-gold-300">{formatCurrency(pricing.totalAmount)}</span>
                </div>
              </div>

              <button type="submit" disabled={processing || savingLater} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60">
                <CreditCard className="h-4 w-4" />
                {processing ? 'Processing...' : 'Confirm & Proceed to Payment'}
              </button>
              <button
                type="button"
                disabled={processing || savingLater}
                onClick={handleSaveForLater}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-gold-400/45 bg-ocean-900/70 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300 transition hover:bg-gold-400/15 disabled:opacity-60"
              >
                <Bookmark className="h-4 w-4" />
                {savingLater ? 'Saving Journey...' : 'Save Booking & Pay Later'}
              </button>
              <p className="mt-4 flex items-center gap-2 text-[11px] text-ivory-200/65">
                <Lock className="h-3.5 w-3.5 shrink-0 text-gold-300" />
                Razorpay INR Test Mode active when configured; otherwise runs in labeled DEMO MODE.
              </p>
            </div>
          </aside>
        </form>
      </div>

      <DemoPaymentModal
        isOpen={Boolean(demoModal)}
        onClose={() => { if (!payingDemo) setDemoModal(null); }}
        booking={demoModal?.booking}
        order={demoModal?.order}
        processing={payingDemo}
        onSimulateOutcome={handleSimulateDemoOutcome}
      />
    </div>
  );
}
