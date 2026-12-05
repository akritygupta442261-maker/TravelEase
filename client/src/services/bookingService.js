import api from './api';
import { DEMO_COUPONS, PACKAGES } from '../data/catalogData';

const DEMO_BOOKINGS_KEY = 'travelease_demo_bookings_v1';

function readDemoBookings() {
  try {
    const raw = localStorage.getItem(DEMO_BOOKINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeDemoBookings(list) {
  try {
    localStorage.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage error
  }
}

export async function validateCouponCode({ code, orderAmount, isDemo }) {
  const normalized = code.trim().toUpperCase();
  if (!isDemo) {
    try {
      const { data } = await api.post('/coupons/validate', { code: normalized, orderAmount });
      return data.data;
    } catch (err) {
      if (!err.message.includes('Network')) throw err;
    }
  }

  const demo = DEMO_COUPONS[normalized];
  if (!demo) {
    throw new Error('Coupon code not found. Try TRAVELEASE10 or LUXURY15000.');
  }
  const discountAmount =
    demo.type === 'percent'
      ? Math.round((orderAmount * demo.value) / 100)
      : Math.min(demo.value, orderAmount);
  return { code: normalized, description: demo.label, discountAmount };
}

export async function createBookingRecord(payload, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.post('/bookings', payload);
    return data.data;
  }

  const pkg = PACKAGES.find((p) => p.id === payload.packageId || p.slug === payload.packageId);
  if (!pkg) throw new Error('Package not found');

  const subtotal = pkg.price * payload.travelersCount;
  const conciergeFee = Math.round(subtotal * 0.05);
  let discountAmount = 0;
  if (payload.couponCode && DEMO_COUPONS[payload.couponCode.toUpperCase()]) {
    const c = DEMO_COUPONS[payload.couponCode.toUpperCase()];
    discountAmount =
      c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : Math.min(c.value, subtotal);
  }
  const totalAmount = Math.max(0, subtotal + conciergeFee - discountAmount);

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(16).slice(2, 8).toUpperCase();
  const booking = {
    _id: `demo_bk_${Date.now()}`,
    bookingCode: `TE-${datePart}-${rand}`,
    package: {
      _id: pkg.id,
      title: pkg.title,
      slug: pkg.slug,
      destinationName: pkg.destination,
      duration: pkg.duration,
      image: pkg.image,
      cancellationPolicy: pkg.cancellationPolicy,
    },
    destinationName: pkg.destination,
    departureDate: payload.departureDate,
    travelersCount: payload.travelersCount,
    travelersInfo: payload.travelersInfo,
    leadContact: payload.leadContact,
    pricing: { unitPrice: pkg.price, subtotal, conciergeFee, discountAmount, totalAmount, currency: 'INR' },
    couponCode: payload.couponCode || null,
    status: 'Pending',
    paymentStatus: 'Pending',
    paymentMode: 'Demo',
    createdAt: new Date().toISOString(),
  };

  writeDemoBookings([booking, ...readDemoBookings()]);
  return booking;
}

export async function createPaymentOrder(bookingId, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.post('/payments/create-order', { bookingId });
    return data.data;
  }
  return { mode: 'Demo', orderId: `demo_order_${Date.now()}`, bookingId, currency: 'INR' };
}

export async function verifyBookingPayment(payload, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.post('/payments/verify', payload);
    return data.data;
  }
  const nowIso = new Date().toISOString();
  const list = readDemoBookings().map((bk) =>
    bk._id === payload.bookingId
      ? {
          ...bk,
          status: 'Confirmed',
          paymentStatus: 'Paid',
          paymentMode: 'Demo',
          razorpayOrderId: bk.razorpayOrderId || `demo_order_${Date.now()}`,
          razorpayPaymentId: `demo_pay_${Date.now()}`,
          confirmedAt: nowIso,
          updatedAt: nowIso,
        }
      : bk
  );
  writeDemoBookings(list);
  return list.find((bk) => bk._id === payload.bookingId);
}

export async function fetchMyBookings({ isDemo }) {
  if (!isDemo) {
    const { data } = await api.get('/bookings/my');
    return data.data || [];
  }
  return readDemoBookings();
}

export async function fetchBookingByCode(code, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.get(`/bookings/${encodeURIComponent(code)}`);
    return data.data;
  }
  const found = readDemoBookings().find((b) => b.bookingCode.toUpperCase() === code.toUpperCase());
  if (!found) throw new Error('Booking not found');
  return found;
}

export async function cancelBookingRecord(bookingId, reason, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/bookings/${bookingId}/cancel`, { reason });
    return data.data;
  }
  const list = readDemoBookings();
  const target = list.find((b) => b._id === bookingId);
  if (!target) throw new Error('Booking not found');
  if (target.status === 'Cancelled') throw new Error('Booking is already cancelled');
  const departure = new Date(target.departureDate);
  if (!Number.isNaN(departure.getTime()) && (departure.getTime() - Date.now()) / 3600000 < 48) {
    throw new Error('Online cancellation closes 48 hours before departure.');
  }
  const next = list.map((b) =>
    b._id === bookingId
      ? {
          ...b,
          status: 'Cancelled',
          paymentStatus: b.paymentStatus === 'Paid' ? 'Refunded' : b.paymentStatus,
          cancellationReason: reason || 'Traveler requested cancellation',
          cancelledAt: new Date().toISOString(),
        }
      : b
  );
  writeDemoBookings(next);
  return next.find((b) => b._id === bookingId);
}
