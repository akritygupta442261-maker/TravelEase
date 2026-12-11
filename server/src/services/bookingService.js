import crypto from 'crypto';
import Coupon from '../models/Coupon.js';
import { ApiError } from '../utils/ApiError.js';

export function generateBookingCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TE-${datePart}-${randomPart}`;
}

export function generateTicketId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TE-TKT-${datePart}-${randomPart}`;
}

export async function calculateBookingPricing({ unitPrice, travelersCount, couponCode }) {
  const subtotal = unitPrice * travelersCount;
  const conciergeFee = Math.round(subtotal * 0.05);
  let discountAmount = 0;
  let appliedCode = null;
  let couponDoc = null;

  if (couponCode) {
    const normalized = couponCode.trim().toUpperCase();
    couponDoc = await Coupon.findOne({ code: normalized, isActive: true });

    if (!couponDoc) throw new ApiError(404, 'Coupon code not found or inactive');
    if (couponDoc.expiresAt < new Date()) throw new ApiError(400, 'This coupon has expired');
    if (couponDoc.usedCount >= couponDoc.usageLimit) throw new ApiError(400, 'Coupon usage limit reached');
    if (subtotal < couponDoc.minOrderAmount) {
      throw new ApiError(
        400,
        `Minimum order amount of ₹${couponDoc.minOrderAmount.toLocaleString('en-IN')} required for ${normalized}`
      );
    }

    discountAmount =
      couponDoc.discountType === 'percent'
        ? Math.round((subtotal * couponDoc.discountValue) / 100)
        : couponDoc.discountValue;

    if (couponDoc.maxDiscountAmount) discountAmount = Math.min(discountAmount, couponDoc.maxDiscountAmount);
    discountAmount = Math.min(discountAmount, subtotal);
    appliedCode = couponDoc.code;
  }

  const totalAmount = Math.max(0, subtotal + conciergeFee - discountAmount);

  return {
    pricing: { unitPrice, subtotal, conciergeFee, discountAmount, totalAmount, currency: 'INR' },
    appliedCode,
    couponDoc,
  };
}

export function canCancelBooking(booking) {
  if (booking.status === 'Cancelled') return { allowed: false, reason: 'This booking is already cancelled.' };
  if (booking.status === 'Completed') return { allowed: false, reason: 'Completed journeys cannot be cancelled.' };

  const departure = new Date(booking.departureDate);
  if (!Number.isNaN(departure.getTime())) {
    const hoursUntilDeparture = (departure.getTime() - Date.now()) / (1000 * 60 * 60);
    if (hoursUntilDeparture < 48) {
      return {
        allowed: false,
        reason: 'Online cancellation closes 48 hours before departure. Please contact our 24/7 concierge desk.',
      };
    }
  }

  return { allowed: true };
}
