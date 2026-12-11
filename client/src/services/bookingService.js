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

function generateDemoTicketId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, '0');
  return `TE-TKT-${datePart}-${rand}`;
}

function ensureDemoBookingTicket(bk) {
  const isConfirmed =
    String(bk?.status || '').toUpperCase() === 'CONFIRMED' ||
    String(bk?.status || '').toUpperCase() === 'COMPLETED';
  const isPaid = String(bk?.paymentStatus || '').toUpperCase() === 'PAID';
  if (isConfirmed && isPaid && !bk.ticketId) {
    return {
      ...bk,
      ticketId: generateDemoTicketId(),
      ticketIssuedAt: bk.confirmedAt || bk.updatedAt || bk.createdAt || new Date().toISOString(),
    };
  }
  return bk;
}

function assertLiveBookingId(bookingId) {
  if (!bookingId || String(bookingId).startsWith('demo_bk_')) {
    throw new Error('Demo-session booking IDs cannot be submitted to live database endpoints.');
  }
}

export async function validateCouponCode({ code, orderAmount, isDemo }) {
  const normalized = code.trim().toUpperCase();
  if (!isDemo) {
    try {
      const { data } = await api.post('/coupons/validate', { code: normalized, orderAmount });
      return data.data;
    } catch (err) {
      if (!err.isNetworkError && !err.message.includes('Network')) throw err;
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

function findDemoPackage(packageIdOrSlug, packageContext = null) {
  const candidates = [
    packageIdOrSlug,
    packageContext?.slug,
    packageContext?._id,
    packageContext?.id,
  ].filter(Boolean);

  try {
    const raw = localStorage.getItem('travelease_demo_admin_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.packages)) {
        const hit = parsed.packages.find(
          (p) =>
            candidates.includes(p._id) ||
            candidates.includes(p.id) ||
            candidates.includes(p.slug)
        );
        if (hit) return hit;
      }
    }
  } catch {
    // Fallback to catalogData
  }
  const catalogHit = PACKAGES.find(
    (p) =>
      candidates.includes(p.id) ||
      candidates.includes(p._id) ||
      candidates.includes(p.slug)
  );
  if (catalogHit) return catalogHit;

  // Support packages fetched from the backend API (including admin-created packages)
  if (packageContext && (packageContext.slug || packageContext._id || packageContext.id)) {
    return packageContext;
  }
  return null;
}

function computeDemoPricing(unitPrice, travelersCount, couponCode) {
  const subtotal = unitPrice * travelersCount;
  const conciergeFee = Math.round(subtotal * 0.05);
  let discountAmount = 0;
  let appliedCode = null;
  if (couponCode && DEMO_COUPONS[couponCode.toUpperCase()]) {
    const c = DEMO_COUPONS[couponCode.toUpperCase()];
    discountAmount =
      c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : Math.min(c.value, subtotal);
    appliedCode = couponCode.toUpperCase();
  }
  const totalAmount = Math.max(0, subtotal + conciergeFee - discountAmount);
  return {
    pricing: { unitPrice, subtotal, conciergeFee, discountAmount, totalAmount, currency: 'INR' },
    appliedCode,
  };
}

export async function createBookingRecord(payload, { isDemo, pkg: packageContext = null } = {}) {
  if (!isDemo) {
    const { data } = await api.post('/bookings', payload);
    return data.data;
  }

  const pkg = findDemoPackage(payload.packageId, packageContext);
  if (!pkg || pkg.isAvailable === false) throw new Error('Selected travel package is unavailable');

  const { pricing, appliedCode } = computeDemoPricing(
    pkg.price,
    payload.travelersCount,
    payload.couponCode
  );

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, '0');
  const isSavedForLater = Boolean(payload.saveForLater);
  const booking = {
    _id: `demo_bk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    bookingCode: `TE-${datePart}-${rand}`,
    package: {
      _id: pkg._id || pkg.id,
      title: pkg.title,
      slug: pkg.slug,
      destinationName: pkg.destinationName || pkg.destination,
      destinationSlug: pkg.destinationSlug || '',
      duration: pkg.duration,
      image: pkg.image,
      cancellationPolicy: pkg.cancellationPolicy,
      price: pkg.price,
      isAvailable: pkg.isAvailable !== false,
    },
    destinationName: pkg.destinationName || pkg.destination,
    departureDate: payload.departureDate,
    travelersCount: payload.travelersCount,
    travelersInfo: payload.travelersInfo,
    leadContact: payload.leadContact,
    pricing,
    couponCode: appliedCode,
    status: isSavedForLater ? 'PENDING_PAYMENT' : 'Pending',
    paymentStatus: 'Pending',
    paymentMode: 'Demo',
    ticketId: null,
    ticketIssuedAt: null,
    expiresAt: isSavedForLater ? new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() : null,
    createdAt: new Date().toISOString(),
  };

  writeDemoBookings([booking, ...readDemoBookings()]);
  return booking;
}

export async function updateBookingRecord(bookingId, payload, { isDemo, pkg: packageContext = null } = {}) {
  if (!isDemo) {
    assertLiveBookingId(bookingId);
    const { data } = await api.patch(`/bookings/${bookingId}`, payload);
    return data.data;
  }

  const list = readDemoBookings();
  const existing = list.find((b) => b._id === bookingId);
  if (!existing) throw new Error('Saved booking not found');
  if (existing.paymentStatus === 'Paid' || ['Confirmed', 'Cancelled', 'Completed'].includes(existing.status)) {
    throw new Error('Only unpaid pending bookings can be modified');
  }

  const pkg = findDemoPackage(
    payload.packageId || existing.package?.slug || existing.package?._id,
    packageContext || existing.package
  );
  if (!pkg || pkg.isAvailable === false) {
    throw new Error('Selected travel package is no longer available');
  }

  const travelersCount = payload.travelersCount ?? existing.travelersCount;
  const { pricing, appliedCode } = computeDemoPricing(
    pkg.price,
    travelersCount,
    payload.couponCode !== undefined ? payload.couponCode : existing.couponCode
  );

  const updated = {
    ...existing,
    departureDate: payload.departureDate || existing.departureDate,
    travelersCount,
    travelersInfo: payload.travelersInfo || existing.travelersInfo,
    leadContact: payload.leadContact || existing.leadContact,
    pricing,
    couponCode: appliedCode,
    status: payload.saveForLater ? 'PENDING_PAYMENT' : existing.status || 'Pending',
    updatedAt: new Date().toISOString(),
  };

  writeDemoBookings(list.map((b) => (b._id === bookingId ? updated : b)));
  return updated;
}

export async function createPaymentOrder(bookingId, { isDemo }) {
  if (!isDemo) {
    assertLiveBookingId(bookingId);
    const { data } = await api.post('/payments/create-order', { bookingId });
    return data.data;
  }

  const list = readDemoBookings();
  const booking = list.find((b) => b._id === bookingId);
  if (!booking) throw new Error('Booking not found');
  if (booking.paymentStatus === 'Paid') throw new Error('This booking has already been paid');
  if (booking.status === 'Cancelled') throw new Error('Cannot initiate payment for a cancelled booking');
  if (booking.expiresAt && new Date(booking.expiresAt).getTime() < Date.now()) {
    throw new Error('This saved booking has expired. Please start a fresh reservation.');
  }

  const pkg = findDemoPackage(booking.package?.slug || booking.package?._id);
  if (pkg && pkg.isAvailable === false) {
    throw new Error('This travel package is currently unavailable for booking');
  }

  const previousTotal = booking.pricing?.totalAmount || 0;
  let priceChanged = false;
  let updatedPricing = booking.pricing;
  if (pkg && pkg.price !== booking.pricing?.unitPrice) {
    const recomputed = computeDemoPricing(pkg.price, booking.travelersCount, booking.couponCode);
    updatedPricing = recomputed.pricing;
    priceChanged = updatedPricing.totalAmount !== previousTotal;
  }

  const orderId = `demo_order_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`;
  writeDemoBookings(
    list.map((b) =>
      b._id === bookingId
        ? { ...b, pricing: updatedPricing, paymentMode: 'Demo', razorpayOrderId: orderId }
        : b
    )
  );

  return {
    mode: 'Demo',
    orderId,
    bookingId,
    currency: 'INR',
    priceChanged,
    previousTotal,
    updatedTotal: updatedPricing?.totalAmount || previousTotal,
    pricing: updatedPricing,
  };
}

export async function verifyBookingPayment(payload, { isDemo }) {
  if (!isDemo) {
    assertLiveBookingId(payload?.bookingId);
    const { data } = await api.post('/payments/verify', payload);
    return data.data;
  }

  const currentList = readDemoBookings();
  const target = currentList.find((bk) => bk._id === payload.bookingId);
  if (!target) throw new Error('Booking not found');
  if (target.status === 'Cancelled') throw new Error('Cannot confirm payment for a cancelled booking');
  if (target.paymentStatus === 'Paid') throw new Error('This booking has already been paid');

  const nowIso = new Date().toISOString();
  const outcome = ['SUCCESS', 'FAILED', 'PENDING'].includes(payload.outcome) ? payload.outcome : 'SUCCESS';
  const method = payload.method === 'Demo Card' ? 'Demo Card' : 'Demo QR';
  const datePart = nowIso.slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, '0');
  const txnId = `DEMO-TXN-${datePart}-${rand}`;

  const list = currentList.map((bk) => {
    if (bk._id !== payload.bookingId) return bk;
    const prevAttempts = Array.isArray(bk.paymentAttempts) ? bk.paymentAttempts : [];
    const attempt = {
      _id: `demo_pay_att_${Date.now()}`,
      transactionId: txnId,
      orderId: bk.razorpayOrderId || `demo_order_${bk.bookingCode}`,
      amount: bk.pricing?.totalAmount || 0,
      currency: 'INR',
      paymentMode: 'DEMO',
      paymentMethod: method,
      status: outcome,
      isDemo: true,
      attemptNumber: prevAttempts.length + 1,
      createdAt: nowIso,
    };

    const nextPaymentStatus =
      outcome === 'SUCCESS' ? 'Paid' : outcome === 'FAILED' ? 'Failed' : 'Pending';
    const nextBookingStatus = outcome === 'SUCCESS' ? 'Confirmed' : 'PENDING_PAYMENT';
    const nextTicketId = outcome === 'SUCCESS' ? bk.ticketId || generateDemoTicketId() : null;

    return {
      ...bk,
      status: nextBookingStatus,
      paymentStatus: nextPaymentStatus,
      paymentMode: 'Demo',
      paymentMethod: method,
      razorpayOrderId: bk.razorpayOrderId || `demo_order_${bk.bookingCode}`,
      razorpayPaymentId: txnId,
      confirmedAt: outcome === 'SUCCESS' ? nowIso : bk.confirmedAt || null,
      expiresAt: outcome === 'SUCCESS' ? null : bk.expiresAt,
      ticketId: nextTicketId,
      ticketIssuedAt: outcome === 'SUCCESS' ? bk.ticketIssuedAt || nowIso : null,
      updatedAt: nowIso,
      paymentAttempts: [attempt, ...prevAttempts],
      statusHistory: [
        ...(bk.statusHistory || []),
        {
          status: nextBookingStatus,
          note: `DEMO PAYMENT ${outcome} via ${method} (${txnId})`,
          updatedByName: 'Traveler',
          timestamp: nowIso,
        },
      ],
    };
  });
  writeDemoBookings(list);
  const updated = list.find((bk) => bk._id === payload.bookingId);
  if (!updated) throw new Error('Booking not found');
  return { ...updated, outcome };
}

export async function fetchBookingPaymentStatus(bookingId, { isDemo }) {
  if (!isDemo) {
    assertLiveBookingId(bookingId);
    const { data } = await api.get(`/payments/booking/${encodeURIComponent(bookingId)}/status`);
    return data.data;
  }
  const bk = readDemoBookings().find((b) => b._id === bookingId);
  if (!bk) throw new Error('Booking not found');
  return {
    bookingId: bk._id,
    bookingCode: bk.bookingCode,
    packageTitle: bk.package?.title || bk.destinationName,
    bookingStatus: bk.status,
    paymentStatus: bk.paymentStatus,
    paymentMode: bk.paymentMode === 'Razorpay' ? 'LIVE' : 'DEMO',
    paymentMethod: bk.paymentMethod || 'Demo QR',
    transactionId: bk.razorpayPaymentId || '—',
    orderId: bk.razorpayOrderId || '—',
    amount: bk.pricing?.totalAmount || 0,
    confirmedAt: bk.confirmedAt || null,
    refundDetails: bk.refundDetails || { status: 'None' },
    attempts: bk.paymentAttempts || [],
  };
}

export async function fetchMyPayments({ isDemo }) {
  if (!isDemo) {
    const { data } = await api.get('/payments/my');
    return data.data || [];
  }

  const bookings = readDemoBookings();
  const records = [];

  for (const bk of bookings) {
    const attempts = Array.isArray(bk.paymentAttempts) ? bk.paymentAttempts : [];
    const expired =
      String(bk.status).toUpperCase() === 'EXPIRED' ||
      (bk.expiresAt && new Date(bk.expiresAt).getTime() < Date.now());
    const eligible =
      bk.status !== 'Cancelled' &&
      bk.status !== 'Completed' &&
      bk.paymentStatus !== 'Paid' &&
      bk.paymentStatus !== 'Refunded' &&
      !expired;

    if (attempts.length > 0) {
      for (const att of attempts) {
        const effectiveStatus =
          att.status === 'SUCCESS' && bk.paymentStatus === 'Refunded' ? 'REFUNDED' : att.status;
        records.push({
          _id: att._id || `${bk._id}_${att.transactionId}`,
          transactionId: att.transactionId,
          orderId: att.orderId || bk.razorpayOrderId || '—',
          bookingId: bk._id,
          bookingCode: bk.bookingCode,
          packageTitle: bk.package?.title || bk.destinationName || 'Curated Package',
          destinationName: bk.destinationName || '',
          departureDate: bk.departureDate || '',
          amount: att.amount ?? bk.pricing?.totalAmount ?? 0,
          currency: att.currency || 'INR',
          paymentMethod: att.paymentMethod || 'Demo QR',
          paymentMode: att.paymentMode || 'DEMO',
          status: effectiveStatus || 'PENDING',
          isDemo: att.isDemo !== false,
          attemptNumber: att.attemptNumber || 1,
          paymentDate: att.createdAt || bk.updatedAt || bk.createdAt,
          canPayNow: effectiveStatus === 'PENDING' && eligible,
          canRetry: effectiveStatus === 'FAILED' && eligible,
          booking: bk,
          attempts,
        });
      }
      continue;
    }

    if (bk.status === 'Cancelled' && bk.paymentStatus === 'Pending') continue;
    const rawStatus = String(bk.paymentStatus || 'Pending').toUpperCase();
    const status =
      rawStatus === 'PAID' || rawStatus === 'SUCCESS'
        ? 'SUCCESS'
        : rawStatus === 'FAILED'
        ? 'FAILED'
        : rawStatus === 'REFUNDED'
        ? 'REFUNDED'
        : 'PENDING';

    records.push({
      _id: `demo_bk_pay_${bk._id}`,
      transactionId: bk.razorpayPaymentId || '—',
      orderId: bk.razorpayOrderId || '—',
      bookingId: bk._id,
      bookingCode: bk.bookingCode,
      packageTitle: bk.package?.title || bk.destinationName || 'Curated Package',
      destinationName: bk.destinationName || '',
      departureDate: bk.departureDate || '',
      amount: bk.pricing?.totalAmount || 0,
      currency: bk.pricing?.currency || 'INR',
      paymentMethod: bk.paymentMethod || (bk.paymentMode === 'Razorpay' ? 'Razorpay' : 'Demo'),
      paymentMode: bk.paymentMode === 'Razorpay' ? 'LIVE' : 'DEMO',
      status,
      isDemo: bk.paymentMode !== 'Razorpay',
      attemptNumber: 1,
      paymentDate: bk.confirmedAt || bk.updatedAt || bk.createdAt,
      canPayNow: status === 'PENDING' && eligible,
      canRetry: status === 'FAILED' && eligible,
      booking: bk,
      attempts: [],
    });
  }

  return records.sort((a, b) => new Date(b.paymentDate || 0) - new Date(a.paymentDate || 0));
}

export async function fetchMyBookings({ isDemo }) {
  if (!isDemo) {
    const { data } = await api.get('/bookings/my');
    return data.data || [];
  }
  const list = readDemoBookings();
  let changed = false;
  const normalized = list.map((bk) => {
    const updated = ensureDemoBookingTicket(bk);
    if (updated !== bk) changed = true;
    return updated;
  });
  if (changed) writeDemoBookings(normalized);
  return normalized;
}

export async function fetchBookingByCode(code, { isDemo }) {
  if (!isDemo) {
    if (String(code).startsWith('demo_bk_')) {
      throw new Error('Booking not found');
    }
    const { data } = await api.get(`/bookings/${encodeURIComponent(code)}`);
    return data.data;
  }
  const raw = readDemoBookings();
  const target = String(code || '').trim().toUpperCase();
  const found = raw.find(
    (b) => b.bookingCode?.toUpperCase() === target || String(b._id).toUpperCase() === target
  );
  if (!found) throw new Error('Booking not found');
  const ensured = ensureDemoBookingTicket(found);
  if (ensured !== found) {
    writeDemoBookings(raw.map((b) => (b._id === ensured._id ? ensured : b)));
  }
  return ensured;
}

export async function verifyDigitalTicket(ticketId) {
  const normalized = String(ticketId || '').trim().toUpperCase();
  if (!normalized) throw new Error('Ticket ID is required');

  let backendResult = null;
  try {
    const { data } = await api.get(`/bookings/verify-ticket/${encodeURIComponent(normalized)}`);
    backendResult = data?.data || null;
  } catch {
    // Check local demo bookings if backend is offline or ticket is demo-only
  }

  if (backendResult && backendResult.bookingCode) {
    return backendResult;
  }

  const demoBk = readDemoBookings().find(
    (b) => b.ticketId && b.ticketId.toUpperCase() === normalized
  );
  if (demoBk) {
    const isCancelled = demoBk.status === 'Cancelled' || demoBk.paymentStatus === 'Refunded';
    const isPaid = demoBk.paymentStatus === 'Paid';
    const isConfirmed = demoBk.status === 'Confirmed' || demoBk.status === 'Completed';
    const valid = !isCancelled && isPaid && isConfirmed;

    return {
      valid,
      isDemoTicket: true,
      reason: isCancelled
        ? 'This demo booking has been cancelled. Ticket is invalid.'
        : valid
        ? 'Valid TravelEase demo digital ticket.'
        : 'Payment is incomplete for this booking. Ticket is invalid.',
      ticketId: demoBk.ticketId,
      bookingCode: demoBk.bookingCode,
      bookingStatus: demoBk.status,
      paymentStatus: demoBk.paymentStatus,
      packageTitle: demoBk.package?.title || demoBk.destinationName,
      destinationName: demoBk.destinationName,
      departureDate: demoBk.departureDate,
      travelersCount: demoBk.travelersCount,
      customerName: demoBk.leadContact?.name || 'Demo Traveler',
      issuedAt: demoBk.ticketIssuedAt || demoBk.confirmedAt || demoBk.createdAt,
      cancelledAt: demoBk.cancelledAt || null,
    };
  }

  return (
    backendResult || {
      valid: false,
      ticketId: normalized,
      reason: 'Ticket ID not found or invalid.',
    }
  );
}

export async function cancelBookingRecord(bookingId, reason, { isDemo }) {
  if (!isDemo) {
    assertLiveBookingId(bookingId);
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
          refundDetails:
            b.paymentStatus === 'Paid'
              ? {
                  status: 'Refund Required',
                  note: 'Demo payment cancelled; refund tracked for review.',
                  requestedAt: new Date().toISOString(),
                }
              : b.refundDetails,
          cancellationReason: reason || 'Traveler requested cancellation',
          cancelledAt: new Date().toISOString(),
        }
      : b
  );
  writeDemoBookings(next);
  return next.find((b) => b._id === bookingId);
}
