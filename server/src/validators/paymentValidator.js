import { z } from 'zod';

export const createOrderSchema = z.object({
  bookingId: z.string().trim().min(1, 'Booking ID is required'),
});

export const verifyPaymentSchema = z.object({
  bookingId: z.string().trim().min(1, 'Booking ID is required'),
  mode: z.enum(['Razorpay', 'Demo']),
  method: z.enum(['Demo QR', 'Demo Card', 'Razorpay']).optional(),
  outcome: z.enum(['SUCCESS', 'FAILED', 'PENDING']).optional().default('SUCCESS'),
  razorpay_order_id: z.string().trim().optional(),
  razorpay_payment_id: z.string().trim().optional(),
  razorpay_signature: z.string().trim().optional(),
});
