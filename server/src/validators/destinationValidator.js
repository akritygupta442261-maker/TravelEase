import { z } from 'zod';

export const destinationQuerySchema = z.object({
  q: z.string().trim().optional(),
  country: z.string().trim().optional(),
  category: z.string().trim().optional(),
  season: z.string().trim().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['featured', 'price-asc', 'price-desc', 'rating', 'experiences']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});
