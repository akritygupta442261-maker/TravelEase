import crypto from 'crypto';
import Booking from '../models/Booking.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';
import {
  createPaymentOrder,
  isRazorpayConfigured,
  verifyRazorpaySignature,
} from '../services/paymentService.js';

export const createOrder = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.body.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied for this booking');
  }
  if (booking.paymentStatus === 'Paid') throw new ApiError(400, 'This booking has already been paid');
  if (booking.status === 'Cancelled') throw new ApiError(400, 'Cannot initiate payment for a cancelled booking');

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
    data: { ...orderPayload, bookingCode: booking.bookingCode, bookingId: booking._id },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { bookingId, mode, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied for this booking');
  }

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
      booking.paymentStatus = 'Failed';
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
    booking.razorpayPaymentId = razorpay_payment_id;
  } else {
    if (env.nodeEnv === 'production' && isRazorpayConfigured()) {
      throw new ApiError(403, 'Demo payments are disabled in live production');
    }
    booking.razorpayPaymentId = `demo_pay_${crypto.randomBytes(6).toString('hex')}`;
  }

  booking.paymentMode = mode;
  booking.paymentStatus = 'Paid';
  booking.status = 'Confirmed';
  await booking.save();

  await logUserActivity({
    user: req.user,
    type: 'payment_completed',
    targetType: 'booking',
    targetId: booking._id,
    targetName: booking.destinationName,
    metadata: { bookingCode: booking.bookingCode, mode, totalAmount: booking.pricing?.totalAmount || 0 },
  });

  sendSuccess(res, { message: 'Payment verified and booking confirmed', data: booking });
});
