import mongoose from 'mongoose';
import Wishlist from '../models/Wishlist.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';

async function getOrCreateWishlist(userId) {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) wishlist = await Wishlist.create({ user: userId, destinations: [], packages: [] });
  return wishlist;
}

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await getOrCreateWishlist(req.user._id);
  await wishlist.populate([
    { path: 'destinations', select: 'name slug country region image startingPrice rating bestSeason' },
    { path: 'packages', select: 'title slug destinationName duration price rating image badge' },
  ]);
  sendSuccess(res, { message: 'Wishlist retrieved', data: wishlist });
});

export const toggleWishlistItem = asyncHandler(async (req, res) => {
  const { itemType, itemId } = req.body;
  if (!mongoose.isValidObjectId(itemId)) throw new ApiError(400, 'Invalid item identifier');

  let targetDoc = null;
  if (itemType === 'destination') {
    targetDoc = await Destination.findById(itemId).select('name slug');
    if (!targetDoc) throw new ApiError(404, 'Destination not found');
  } else {
    targetDoc = await Package.findById(itemId).select('title slug');
    if (!targetDoc) throw new ApiError(404, 'Package not found');
  }

  const wishlist = await getOrCreateWishlist(req.user._id);
  const field = itemType === 'destination' ? 'destinations' : 'packages';
  const index = wishlist[field].findIndex((id) => id.toString() === itemId);

  let action;
  if (index >= 0) {
    wishlist[field].splice(index, 1);
    action = 'removed';
  } else {
    wishlist[field].push(itemId);
    action = 'added';
  }

  await wishlist.save();
  await logUserActivity({
    user: req.user,
    type: action === 'added' ? 'wishlist_add' : 'wishlist_remove',
    targetType: itemType,
    targetId: itemId,
    targetSlug: targetDoc.slug || '',
    targetName: targetDoc.name || targetDoc.title || '',
  });
  await wishlist.populate([
    { path: 'destinations', select: 'name slug country region image startingPrice rating bestSeason' },
    { path: 'packages', select: 'title slug destinationName duration price rating image badge' },
  ]);

  sendSuccess(res, {
    message: `Item ${action} ${action === 'added' ? 'to' : 'from'} wishlist`,
    data: { action, wishlist },
  });
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const { itemType, itemId } = req.params;
  if (!['destination', 'package'].includes(itemType)) throw new ApiError(400, 'Invalid item type');

  const wishlist = await getOrCreateWishlist(req.user._id);
  const field = itemType === 'destination' ? 'destinations' : 'packages';
  wishlist[field] = wishlist[field].filter((id) => id.toString() !== itemId);
  await wishlist.save();

  sendSuccess(res, { message: 'Removed from wishlist', data: wishlist });
});
