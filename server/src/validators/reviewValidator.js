import { z } from 'zod';

export const createReviewSchema = z.object({
  destinationId: z.string().trim().optional(),
  packageId: z.string().trim().optional(),
  bookingId: z.string().trim().optional(),
  rating: z.coerce.number().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(10, 'Review must be at least 10 characters').max(1500),
  tripType: z.string().trim().optional(),
  photos: z.array(z.string().url()).max(4).optional().default([]),
});

export const updateReviewSchema = z.object({
  rating: z.coerce.number().min(1).max(5).optional(),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(10).max(1500).optional(),
  photos: z.array(z.string().url()).max(4).optional(),
});
