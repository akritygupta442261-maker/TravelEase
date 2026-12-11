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

export async function createPaymentOrder({ amountInr }) {
  // Always initialize Demo Payment orders so all authenticated travellers
  // receive the same simulated Demo Payment experience without real charges.
  const amountInSubunits = Math.round(amountInr * 100);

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

export async function issueRazorpayRefund({ paymentId, amountInr, notes = {} }) {
  if (!isRazorpayConfigured()) {
    return {
      refunded: false,
      status: 'Refund Required',
      refundId: null,
      note: 'Razorpay gateway is not configured; refund marked for manual review.',
    };
  }
  if (!paymentId || String(paymentId).startsWith('demo_pay_')) {
    return {
      refunded: false,
      status: 'Refund Required',
      refundId: null,
      note: 'Demo payment cannot trigger a live Razorpay refund; refund tracked for manual handling.',
    };
  }

  try {
    const razorpay = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });
    const refund = await razorpay.payments.refund(paymentId, {
      amount: Math.round(amountInr * 100),
      notes,
    });
    return {
      refunded: true,
      status: 'Processed',
      refundId: refund.id,
      note: 'Refund processed via Razorpay payment gateway.',
    };
  } catch (err) {
    return {
      refunded: false,
      status: 'Failed',
      refundId: null,
      note: err?.message || 'Razorpay gateway refund failed; manual follow-up required.',
    };
  }
}
