import { z } from 'zod';

export const createBookingSchema = z.object({
  packageId: z.string().trim().min(1, 'Package identifier is required'),
  departureDate: z.string().trim().min(4, 'Departure date is required'),
  travelersCount: z.coerce.number().int().min(1).max(20),
  travelersInfo: z
    .array(
      z.object({
        fullName: z.string().trim().min(2, 'Traveler name is required'),
        age: z.coerce.number().int().min(1).max(120).optional(),
        passportOrId: z.string().trim().max(40).optional(),
      })
    )
    .min(1, 'At least one traveler record is required'),
  leadContact: z.object({
    name: z.string().trim().min(2, 'Contact name is required'),
    email: z.string().trim().email('Valid contact email is required'),
    phone: z.string().trim().min(5, 'Contact phone is required').max(30),
    specialRequests: z.string().trim().max(500).optional().default(''),
  }),
  couponCode: z.string().trim().max(32).optional().nullable(),
  saveForLater: z.boolean().optional().default(false),
});

export const updateBookingSchema = createBookingSchema.partial();

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(300).optional().default('Traveler requested cancellation'),
});
