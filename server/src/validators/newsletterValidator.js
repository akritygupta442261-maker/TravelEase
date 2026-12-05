import { z } from 'zod';

export const subscribeNewsletterSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.'),
  source: z.enum(['homepage', 'footer', 'checkout']).optional().default('homepage'),
});
