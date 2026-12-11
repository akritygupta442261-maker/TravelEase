import { z } from 'zod';

export const packageQuerySchema = z.object({
  q: z.string().trim().optional(),
  destination: z.string().trim().optional(),
  category: z.string().trim().optional(),
  minDays: z.coerce.number().int().min(1).optional(),
  maxDays: z.coerce.number().int().min(1).optional(),
  maxPrice: z.coerce.number().positive().optional(),
  trending: z.enum(['true', 'false']).optional(),
  sort: z.enum(['featured', 'price-asc', 'price-desc', 'duration', 'rating']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
