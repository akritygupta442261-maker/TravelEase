import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import UserActivity from '../models/UserActivity.js';
import Destination from '../models/Destination.js';
import Wishlist from '../models/Wishlist.js';
import Booking from '../models/Booking.js';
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

function splitDestName(raw = '') {
  const parts = String(raw || '').split(',').map((p) => p.trim()).filter(Boolean);
  return { name: parts[0] || raw || 'Destination', country: parts.slice(1).join(', ') || '' };
}

export const getMyDestinationsActivity = asyncHandler(async (req, res) => {
  const [activities, allDestinations, wishlist, confirmedBookings] = await Promise.all([
    UserActivity.find({
      user: req.user._id,
      type: { $in: ['destination_view', 'package_view', 'booking_started'] },
    })
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean(),
    Destination.find().select('name country slug image').lean(),
    Wishlist.findOne({ user: req.user._id })
      .populate('destinations', 'name country slug image')
      .populate('packages', 'title slug destinationName destinationSlug image')
      .lean(),
    Booking.find({
      user: req.user._id,
      status: 'Confirmed',
      paymentStatus: 'Paid',
    })
      .populate('package', 'title slug destinationName destinationSlug image')
      .sort({ confirmedAt: -1, updatedAt: -1 })
      .lean(),
  ]);

  const bySlug = new Map(allDestinations.map((d) => [d.slug, d]));
  const byId = new Map(allDestinations.map((d) => [String(d._id), d]));
  const findDest = ({ slug, id, name }) => {
    if (slug && bySlug.has(slug)) return bySlug.get(slug);
    if (id && byId.has(String(id))) return byId.get(String(id));
    if (name) {
      const lower = name.toLowerCase();
      return allDestinations.find((d) => lower.includes(d.name.toLowerCase())) || null;
    }
    return null;
  };

  const recentlyViewedMap = new Map();
  const packageSelectedMap = new Map();

  activities.forEach((act) => {
    if (act.type === 'destination_view') {
      const dest = findDest({ slug: act.targetSlug, id: act.targetId, name: act.targetName });
      const parsed = splitDestName(act.targetName);
      const key = dest?.slug || act.targetSlug || act.targetName;
      if (!key || recentlyViewedMap.has(key)) return;
      recentlyViewedMap.set(key, {
        id: `rv-${act._id}`,
        activityId: String(act._id),
        destinationId: dest ? String(dest._id) : act.targetId || '',
        name: dest?.name || parsed.name,
        country: dest?.country || act.metadata?.country || parsed.country,
        slug: dest?.slug || act.targetSlug,
        image: dest?.image || act.metadata?.image || '',
        status: 'Recently Viewed',
        updatedAt: act.updatedAt || act.createdAt,
        removable: true,
      });
    } else if (act.type === 'package_view' || act.type === 'booking_started') {
      const dest = findDest({
        slug: act.metadata?.destinationSlug,
        name: act.metadata?.destination || act.targetName,
      });
      const parsed = splitDestName(act.metadata?.destination || '');
      const key = `${act.targetSlug || act.targetId || act.targetName}`;
      if (!key || packageSelectedMap.has(key)) return;
      packageSelectedMap.set(key, {
        id: `ps-${act._id}`,
        activityId: String(act._id),
        destinationId: dest ? String(dest._id) : '',
        name: dest?.name || parsed.name || act.targetName,
        country: dest?.country || parsed.country,
        slug: dest?.slug || act.metadata?.destinationSlug || '',
        packageSlug: act.targetSlug || '',
        packageTitle: act.targetName || '',
        image: dest?.image || act.metadata?.image || '',
        status: act.type === 'booking_started' ? 'Checkout Selected' : 'Package Selected',
        updatedAt: act.updatedAt || act.createdAt,
        removable: true,
      });
    }
  });

  const savedMap = new Map();
  (wishlist?.destinations || []).forEach((dest) => {
    const key = dest.slug || String(dest._id);
    if (!key || savedMap.has(key)) return;
    savedMap.set(key, {
      id: `sv-${dest._id}`,
      destinationId: String(dest._id),
      name: dest.name,
      country: dest.country,
      slug: dest.slug,
      image: dest.image,
      status: 'Saved Destination',
      updatedAt: wishlist.updatedAt,
      removable: false,
    });
  });

  const bookedMap = new Map();
  confirmedBookings.forEach((bk) => {
    const dest = findDest({
      slug: bk.package?.destinationSlug,
      name: bk.destinationName || bk.package?.destinationName,
    });
    const parsed = splitDestName(bk.destinationName || bk.package?.destinationName || '');
    const key = dest?.slug || bk.destinationName || String(bk._id);
    if (bookedMap.has(key)) return;
    bookedMap.set(key, {
      id: `bk-${bk._id}`,
      bookingId: String(bk._id),
      bookingCode: bk.bookingCode,
      destinationId: dest ? String(dest._id) : '',
      name: dest?.name || parsed.name,
      country: dest?.country || parsed.country,
      slug: dest?.slug || bk.package?.destinationSlug || '',
      packageTitle: bk.package?.title || bk.destinationName,
      image: dest?.image || bk.package?.image || '',
      status: 'Booked Destination',
      updatedAt: bk.confirmedAt || bk.updatedAt || bk.createdAt,
      removable: false,
    });
  });

  return sendSuccess(res, {
    message: 'User destination activity retrieved',
    data: {
      recentlyViewed: Array.from(recentlyViewedMap.values()),
      savedDestinations: Array.from(savedMap.values()),
      packageSelected: Array.from(packageSelectedMap.values()),
      bookedDestinations: Array.from(bookedMap.values()),
    },
  });
});

export const deleteMyActivity = asyncHandler(async (req, res) => {
  const deleted = await UserActivity.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Activity record not found');
  }
  return sendSuccess(res, { message: 'Activity record removed' });
});
