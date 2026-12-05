import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';

const trackSchema = z.object({
  type: z.enum([
    'search',
    'destination_view',
    'package_view',
    'wishlist_add',
    'wishlist_remove',
    'booking_started',
  ]),
  targetType: z.enum(['destination', 'package', 'booking', 'search', 'other']).optional().default('other'),
  targetId: z.string().trim().max(120).optional().default(''),
  targetSlug: z.string().trim().max(140).optional().default(''),
  targetName: z.string().trim().max(160).optional().default(''),
  sessionId: z.string().trim().max(120).optional().default(''),
  metadata: z.record(z.any()).optional().default({}),
});

async function resolveOptionalUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.jwtSecret);
    return await User.findById(decoded.id).select('_id name email role isActive');
  } catch {
    return null;
  }
}

export const trackActivity = asyncHandler(async (req, res) => {
  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid activity tracking payload');
  }

  const user = await resolveOptionalUser(req);
  if (user?.role === 'admin') {
    return sendSuccess(res, { message: 'Admin activity skipped' });
  }

  await logUserActivity({
    user,
    ...parsed.data,
  });

  return sendSuccess(res, { statusCode: 201, message: 'Activity recorded' });
});
