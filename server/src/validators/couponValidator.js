import { z } from 'zod';

export const validateCouponSchema = z.object({
  code: z.string().trim().min(2).max(32),
  orderAmount: z.coerce.number().min(0),
});
