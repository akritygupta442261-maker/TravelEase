import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';

export function isRazorpayConfigured() {
  return Boolean(
    env.razorpayKeyId &&
      env.razorpayKeySecret &&
      !env.razorpayKeyId.includes('placeholder')
  );
}

export async function createPaymentOrder({ amountInr, bookingCode, bookingId }) {
  // Razorpay processes smallest currency unit (paise for INR)
  const amountInSubunits = Math.round(amountInr * 100);

  if (isRazorpayConfigured()) {
    const razorpay = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });

    const order = await razorpay.orders.create({
      amount: amountInSubunits,
      currency: 'INR',
      receipt: bookingCode,
      notes: { bookingId: String(bookingId), bookingCode },
    });

    return {
      mode: 'Razorpay',
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.razorpayKeyId,
    };
  }

  return {
    mode: 'Demo',
    orderId: `demo_order_${crypto.randomBytes(6).toString('hex')}`,
    amount: amountInSubunits,
    currency: 'INR',
    keyId: null,
  };
}

export function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!isRazorpayConfigured()) return false;
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(body)
    .digest('hex');

  return expectedSignature === signature;
}
