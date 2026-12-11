import { z } from 'zod';

const CATEGORIES = [
  'Adventure',
  'Beach Escape',
  'Cultural Journey',
  'Luxury Retreat',
  'Mountain Escape',
  'Romantic Getaway',
];

export const adminDestinationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(100).optional(),
  country: z.string().trim().min(2).max(80),
  region: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(5).max(200),
  shortDescription: z.string().trim().min(10).max(500),
  startingPrice: z.coerce.number().min(1000),
  bestSeason: z.string().trim().min(2).max(60),
  climate: z.string().trim().min(2).max(60),
  experiencesCount: z.coerce.number().int().min(1).default(12),
  coordinates: z
    .object({
      lat: z.coerce.number().min(-90).max(90),
      lng: z.coerce.number().min(-180).max(180),
    })
    .default({ lat: 0, lng: 0 }),
  categories: z.array(z.enum(CATEGORIES)).min(1),
  seasons: z.array(z.enum(['Spring', 'Summer', 'Autumn', 'Winter'])).optional(),
  image: z.string().trim().url(),
  gallery: z.array(z.string().trim().url()).optional(),
  highlight: z.string().trim().optional().default(''),
  isFeatured: z.boolean().optional().default(false),
});

export const adminUpdateDestinationSchema = adminDestinationSchema.partial();

export const adminPackageSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().trim().min(3).max(140).optional(),
  destination: z.string().trim().min(1),
  durationDays: z.coerce.number().int().min(1).max(60),
  duration: z.string().trim().min(3).max(60),
  price: z.coerce.number().min(1000),
  maxTravelers: z.coerce.number().int().min(1).max(50).default(6),
  badge: z.string().trim().default('Curated Edition'),
  category: z.enum(CATEGORIES),
  image: z.string().trim().url(),
  description: z.string().trim().min(10),
  hotelDetails: z.string().trim().min(5),
  transportation: z.string().trim().min(5),
  meals: z.string().trim().min(3),
  cancellationPolicy: z.string().trim().min(5),
  activities: z.array(z.string().trim().min(1)).optional().default([]),
  includedServices: z.array(z.string().trim().min(1)).optional().default([]),
  excludedServices: z.array(z.string().trim().min(1)).optional().default([]),
  availableDates: z.array(z.string().trim().min(1)).optional().default([]),
  isTrending: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
});

export const adminUpdatePackageSchema = adminPackageSchema.partial();

export const adminBookingStatusSchema = z.object({
  status: z.enum(['Pending', 'PENDING_PAYMENT', 'Confirmed', 'Cancelled', 'Completed']),
  reason: z.string().trim().max(300).optional().default(''),
});

export const adminReviewModerationSchema = z.object({
  status: z.enum(['Pending', 'Verified', 'Rejected']),
  note: z.string().trim().max(300).optional().default(''),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  isActive: z.boolean().optional(),
  reason: z.string().trim().max(300).optional().default(''),
});

export const adminPaymentNoteSchema = z.object({
  note: z.string().trim().max(1000).optional().default(''),
});

export const adminCouponSchema = z.object({
  code: z.string().trim().min(3).max(24),
  description: z.string().trim().min(4).max(160),
  discountType: z.enum(['percent', 'fixed']),
  discountValue: z.coerce.number().min(1),
  minOrderAmount: z.coerce.number().min(0).default(0),
  expiresAt: z.string().trim().min(4),
  usageLimit: z.coerce.number().int().min(1).default(500),
});
