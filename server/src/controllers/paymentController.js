import crypto from 'crypto';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';
import { calculateBookingPricing, generateTicketId } from '../services/bookingService.js';
import {
  createPaymentOrder,
  verifyRazorpaySignature,
} from '../services/paymentService.js';

const activeVerifications = new Set();

export const createOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.body.bookingId)) {
    throw new ApiError(400, 'Invalid booking ID format');
  }
  const booking = await Booking.findById(req.body.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied for this booking');
  }
  if (booking.paymentStatus === 'Paid') throw new ApiError(400, 'This booking has already been paid');
  if (booking.paymentStatus === 'Refunded') throw new ApiError(400, 'This booking has already been refunded');
  if (booking.status === 'Cancelled') throw new ApiError(400, 'Cannot initiate payment for a cancelled booking');
  if (booking.expiresAt && new Date(booking.expiresAt).getTime() < Date.now()) {
    throw new ApiError(400, 'This saved booking has expired. Please start a fresh reservation.');
  }

  // Recheck current package availability & price before initiating payment
  const pkg = await Package.findById(booking.package);
  if (!pkg || !pkg.isAvailable) {
    throw new ApiError(400, 'This travel package is currently unavailable for booking');
  }
  if (booking.travelersCount > pkg.maxTravelers) {
    throw new ApiError(400, `This package now supports up to ${pkg.maxTravelers} travelers per booking`);
  }

  const previousTotal = booking.pricing?.totalAmount || 0;
  let priceChanged = false;
  if (pkg.price !== booking.pricing?.unitPrice) {
    let refreshed;
    try {
      refreshed = await calculateBookingPricing({
        unitPrice: pkg.price,
        travelersCount: booking.travelersCount,
        couponCode: booking.couponCode,
      });
    } catch {
      refreshed = await calculateBookingPricing({
        unitPrice: pkg.price,
        travelersCount: booking.travelersCount,
        couponCode: null,
      });
    }
    booking.pricing = refreshed.pricing;
    booking.couponCode = refreshed.appliedCode;
    priceChanged = refreshed.pricing.totalAmount !== previousTotal;
  }

  const orderPayload = await createPaymentOrder({
    amountInr: booking.pricing.totalAmount,
    bookingCode: booking.bookingCode,
    bookingId: booking._id,
  });

  booking.paymentMode = orderPayload.mode;
  booking.razorpayOrderId = orderPayload.orderId;
  await booking.save();

  sendSuccess(res, {
    message:
      orderPayload.mode === 'Razorpay'
        ? 'Razorpay test order created'
        : 'Demo payment order initialized',
    data: {
      ...orderPayload,
      bookingCode: booking.bookingCode,
      bookingId: booking._id,
      priceChanged,
      previousTotal,
      updatedTotal: booking.pricing.totalAmount,
      pricing: booking.pricing,
    },
  });
});

async function generateUniqueDemoTransactionId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  for (let i = 0; i < 5; i += 1) {
    const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
    const candidate = `DEMO-TXN-${datePart}-${rand}`;
    // eslint-disable-next-line no-await-in-loop
    const exists = await Payment.exists({ transactionId: candidate });
    if (!exists) return candidate;
  }
  return `DEMO-TXN-${datePart}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    bookingId,
    mode,
    method,
    outcome = 'SUCCESS',
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body;

  if (!mongoose.isValidObjectId(bookingId)) {
    throw new ApiError(400, 'Invalid booking ID format');
  }
  const lockKey = String(bookingId);
  if (activeVerifications.has(lockKey)) {
    throw new ApiError(409, 'Payment verification is already in progress for this booking');
  }
  activeVerifications.add(lockKey);

  try {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied for this booking');
  }
  if (booking.status === 'Cancelled') {
    throw new ApiError(400, 'Cannot confirm payment for a cancelled booking');
  }
  if (booking.paymentStatus === 'Refunded') {
    throw new ApiError(400, 'This booking has already been refunded');
  }
  if (booking.expiresAt && new Date(booking.expiresAt).getTime() < Date.now()) {
    throw new ApiError(400, 'This saved booking has expired. Please start a fresh reservation.');
  }
  const existingSuccessPayment = await Payment.findOne({ booking: booking._id, status: 'SUCCESS' }).lean();
  if (booking.paymentStatus === 'Paid' || existingSuccessPayment) {
    throw new ApiError(400, 'This booking has already been paid');
  }

  const pkg = await Package.findById(booking.package);
  if (!pkg || !pkg.isAvailable) {
    throw new ApiError(400, 'This travel package is currently unavailable');
  }

  const attemptNumber = (await Payment.countDocuments({ booking: booking._id })) + 1;

  if (mode === 'Razorpay') {
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new ApiError(400, 'Missing Razorpay verification parameters');
    }
    const valid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });
    if (!valid) {
      await Payment.create({
        booking: booking._id,
        user: req.user._id,
        bookingCode: booking.bookingCode,
        transactionId: razorpay_payment_id,
        orderId: razorpay_order_id,
        amount: booking.pricing?.totalAmount || 0,
        currency: booking.pricing?.currency || 'INR',
        paymentMode: 'LIVE',
        paymentMethod: 'Razorpay',
        status: 'FAILED',
        isDemo: false,
        attemptNumber,
      });

      booking.paymentStatus = 'Failed';
      booking.paymentMode = 'Razorpay';
      booking.paymentMethod = 'Razorpay';
      booking.status = 'PENDING_PAYMENT';
      booking.statusHistory.push({
        status: 'PENDING_PAYMENT',
        note: 'Razorpay signature verification failed',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role || 'user',
        timestamp: new Date(),
      });
      await booking.save();
      await logUserActivity({
        user: req.user,
        type: 'payment_failed',
        targetType: 'booking',
        targetId: booking._id,
        targetName: booking.destinationName,
        metadata: { bookingCode: booking.bookingCode, mode, totalAmount: booking.pricing?.totalAmount || 0 },
      });
      throw new ApiError(400, 'Razorpay payment signature verification failed');
    }

    const payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      bookingCode: booking.bookingCode,
      transactionId: razorpay_payment_id,
      orderId: razorpay_order_id,
      amount: booking.pricing?.totalAmount || 0,
      currency: booking.pricing?.currency || 'INR',
      paymentMode: 'LIVE',
      paymentMethod: 'Razorpay',
      status: 'SUCCESS',
      isDemo: false,
      attemptNumber,
    });

    booking.razorpayPaymentId = razorpay_payment_id;
    booking.paymentMode = 'Razorpay';
    booking.paymentMethod = 'Razorpay';
    booking.paymentStatus = 'Paid';
    booking.status = 'Confirmed';
    booking.confirmedAt = new Date();
    booking.expiresAt = null;
    booking.ticketId = booking.ticketId || generateTicketId();
    booking.ticketIssuedAt = booking.ticketIssuedAt || new Date();
    booking.statusHistory.push({
      status: 'Confirmed',
      note: `Live Razorpay payment verified (${razorpay_payment_id})`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role || 'user',
      timestamp: new Date(),
    });
    await booking.save();
    await booking.populate('package', 'title slug destinationName destinationSlug duration image cancellationPolicy price isAvailable');

    await logUserActivity({
      user: req.user,
      type: 'payment_completed',
      targetType: 'booking',
      targetId: booking._id,
      targetName: booking.destinationName,
      metadata: { bookingCode: booking.bookingCode, mode, transactionId: razorpay_payment_id, totalAmount: booking.pricing?.totalAmount || 0 },
    });

    return sendSuccess(res, {
      message: 'Payment verified and booking confirmed',
      data: { ...booking.toObject(), latestPayment: payment, outcome: 'SUCCESS' },
    });
  }

  // DEMO PAYMENT SYSTEM (enabled for all authenticated travellers)
  const demoMethod = method === 'Demo Card' ? 'Demo Card' : 'Demo QR';
  const txnId = await generateUniqueDemoTransactionId();
  const normalizedOutcome = ['SUCCESS', 'FAILED', 'PENDING'].includes(outcome) ? outcome : 'SUCCESS';

  const payment = await Payment.create({
    booking: booking._id,
    user: req.user._id,
    bookingCode: booking.bookingCode,
    transactionId: txnId,
    orderId: booking.razorpayOrderId || `demo_order_${booking.bookingCode}`,
    amount: booking.pricing?.totalAmount || 0,
    currency: booking.pricing?.currency || 'INR',
    paymentMode: 'DEMO',
    paymentMethod: demoMethod,
    status: normalizedOutcome,
    isDemo: true,
    attemptNumber,
  });

  booking.razorpayPaymentId = txnId;
  booking.paymentMode = 'Demo';
  booking.paymentMethod = demoMethod;

  if (normalizedOutcome === 'SUCCESS') {
    booking.paymentStatus = 'Paid';
    booking.status = 'Confirmed';
    booking.confirmedAt = new Date();
    booking.expiresAt = null;
    booking.ticketId = booking.ticketId || generateTicketId();
    booking.ticketIssuedAt = booking.ticketIssuedAt || new Date();
    booking.statusHistory.push({
      status: 'Confirmed',
      note: `DEMO PAYMENT verified via ${demoMethod} (${txnId})`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role || 'user',
      timestamp: new Date(),
    });
    await booking.save();
    await logUserActivity({
      user: req.user,
      type: 'payment_completed',
      targetType: 'booking',
      targetId: booking._id,
      targetName: booking.destinationName,
      metadata: { bookingCode: booking.bookingCode, mode: 'Demo', method: demoMethod, transactionId: txnId, totalAmount: booking.pricing?.totalAmount || 0 },
    });
  } else if (normalizedOutcome === 'FAILED') {
    booking.paymentStatus = 'Failed';
    booking.status = 'PENDING_PAYMENT';
    booking.statusHistory.push({
      status: 'PENDING_PAYMENT',
      note: `DEMO PAYMENT failed via ${demoMethod} (${txnId})`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role || 'user',
      timestamp: new Date(),
    });
    await booking.save();
    await logUserActivity({
      user: req.user,
      type: 'payment_failed',
      targetType: 'booking',
      targetId: booking._id,
      targetName: booking.destinationName,
      metadata: { bookingCode: booking.bookingCode, mode: 'Demo', method: demoMethod, transactionId: txnId, totalAmount: booking.pricing?.totalAmount || 0 },
    });
  } else {
    booking.paymentStatus = 'Pending';
    booking.status = 'PENDING_PAYMENT';
    booking.statusHistory.push({
      status: 'PENDING_PAYMENT',
      note: `DEMO PAYMENT marked pending via ${demoMethod} (${txnId})`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role || 'user',
      timestamp: new Date(),
    });
    await booking.save();
  }

  await booking.populate('package', 'title slug destinationName destinationSlug duration image cancellationPolicy price isAvailable');
  const paymentFilter =
    req.user.role === 'admin'
      ? { booking: booking._id }
      : { booking: booking._id, user: req.user._id };
  const attempts = await Payment.find(paymentFilter).sort({ createdAt: -1 }).lean();

  const messageMap = {
    SUCCESS: 'Demo payment verified and booking confirmed',
    FAILED: 'Demo payment failed. You can retry payment anytime.',
    PENDING: 'Demo payment is pending confirmation.',
  };

  sendSuccess(res, {
    message: messageMap[normalizedOutcome],
    data: {
      ...booking.toObject(),
      paymentAttempts: attempts,
      latestPayment: payment,
      outcome: normalizedOutcome,
    },
  });
  } finally {
    activeVerifications.delete(lockKey);
  }
});

function normalizeStatusFromBooking(paymentStatus) {
  const s = String(paymentStatus || 'Pending').toUpperCase();
  if (s === 'PAID' || s === 'SUCCESS') return 'SUCCESS';
  if (s === 'FAILED') return 'FAILED';
  if (s === 'REFUNDED') return 'REFUNDED';
  return 'PENDING';
}

export const getMyPayments = asyncHandler(async (req, res) => {
  const [paymentDocs, userBookings] = await Promise.all([
    Payment.find({ user: req.user._id }).sort({ createdAt: -1 }).lean(),
    Booking.find({ user: req.user._id })
      .populate(
        'package',
        'title slug destinationName destinationSlug duration image cancellationPolicy price isAvailable'
      )
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const bookingMap = new Map(userBookings.map((bk) => [String(bk._id), bk]));
  const attemptsByBooking = new Map();
  for (const att of paymentDocs) {
    const bId = String(att.booking);
    if (!attemptsByBooking.has(bId)) attemptsByBooking.set(bId, []);
    attemptsByBooking.get(bId).push(att);
  }

  const isBookingEligibleForPayment = (bk) => {
    if (!bk) return false;
    const expired =
      String(bk.status).toUpperCase() === 'EXPIRED' ||
      (bk.expiresAt && new Date(bk.expiresAt).getTime() < Date.now());
    return (
      bk.status !== 'Cancelled' &&
      bk.status !== 'Completed' &&
      bk.paymentStatus !== 'Paid' &&
      bk.paymentStatus !== 'Refunded' &&
      !expired
    );
  };

  const records = paymentDocs.map((p) => {
    const bk = bookingMap.get(String(p.booking)) || null;
    const effectiveStatus =
      p.status === 'SUCCESS' && bk?.paymentStatus === 'Refunded' ? 'REFUNDED' : p.status;
    const eligible = isBookingEligibleForPayment(bk);
    return {
      _id: p._id,
      transactionId: p.transactionId,
      orderId: p.orderId || bk?.razorpayOrderId || '—',
      bookingId: String(p.booking),
      bookingCode: p.bookingCode || bk?.bookingCode || '—',
      packageTitle: bk?.package?.title || bk?.destinationName || 'Curated Package',
      destinationName: bk?.destinationName || '',
      departureDate: bk?.departureDate || '',
      amount: p.amount ?? bk?.pricing?.totalAmount ?? 0,
      currency: p.currency || bk?.pricing?.currency || 'INR',
      paymentMethod: p.paymentMethod || (p.paymentMode === 'LIVE' ? 'Razorpay' : 'Demo QR'),
      paymentMode: p.paymentMode || (p.isDemo === false ? 'LIVE' : 'DEMO'),
      status: effectiveStatus,
      isDemo: p.isDemo !== false,
      attemptNumber: p.attemptNumber || 1,
      paymentDate: p.createdAt,
      canPayNow: effectiveStatus === 'PENDING' && eligible,
      canRetry: effectiveStatus === 'FAILED' && eligible,
      booking: bk,
      attempts: attemptsByBooking.get(String(p.booking)) || [p],
    };
  });

  // Include unpaid/pending or legacy bookings that do not yet have a Payment attempt record
  for (const bk of userBookings) {
    const bId = String(bk._id);
    if (attemptsByBooking.has(bId)) continue;
    if (bk.status === 'Cancelled' && bk.paymentStatus === 'Pending') continue;

    const status = normalizeStatusFromBooking(bk.paymentStatus);
    const eligible = isBookingEligibleForPayment(bk);
    records.push({
      _id: `bk_pay_${bId}`,
      transactionId: bk.razorpayPaymentId || '—',
      orderId: bk.razorpayOrderId || '—',
      bookingId: bId,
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

  records.sort((a, b) => new Date(b.paymentDate || 0) - new Date(a.paymentDate || 0));

  sendSuccess(res, {
    message: 'Payment history retrieved',
    data: records,
  });
});

export const getBookingPaymentStatus = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.bookingId)) {
    throw new ApiError(400, 'Invalid booking ID format');
  }
  const booking = await Booking.findById(req.params.bookingId)
    .populate('package', 'title slug destinationName')
    .lean();
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Access denied for this booking payment status');
  }

  const paymentFilter =
    req.user.role === 'admin'
      ? { booking: booking._id }
      : { booking: booking._id, user: req.user._id };
  const attempts = await Payment.find(paymentFilter).sort({ createdAt: -1 }).lean();

  sendSuccess(res, {
    message: 'Payment status retrieved',
    data: {
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      packageTitle: booking.package?.title || booking.destinationName,
      bookingStatus: booking.status,
      paymentStatus: booking.paymentStatus,
      paymentMode: booking.paymentMode === 'Razorpay' ? 'LIVE' : 'DEMO',
      paymentMethod: booking.paymentMethod || (booking.paymentMode === 'Razorpay' ? 'Razorpay' : 'Demo QR'),
      transactionId: booking.razorpayPaymentId || attempts[0]?.transactionId || '—',
      orderId: booking.razorpayOrderId || attempts[0]?.orderId || '—',
      amount: booking.pricing?.totalAmount || 0,
      confirmedAt: booking.confirmedAt || null,
      refundDetails: booking.refundDetails || { status: 'None' },
      attempts,
    },
  });
});
