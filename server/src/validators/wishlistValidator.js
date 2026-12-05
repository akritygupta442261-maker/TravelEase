import { z } from 'zod';

export const toggleWishlistSchema = z.object({
  itemType: z.enum(['destination', 'package']),
  itemId: z.string().trim().min(1, 'Item ID is required'),
});
