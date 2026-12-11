import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function computeDistribution(reviews) {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of reviews) {
    const rounded = Math.min(5, Math.max(1, Math.round(r.rating)));
    distribution[rounded] += 1;
    sum += r.rating;
  }
  const totalCount = reviews.length;
  const averageRating = totalCount ? Number((sum / totalCount).toFixed(2)) : 0;
  return { averageRating, totalCount, distribution };
}

async function recalculateTargetStats({ destinationId, packageId }) {
  if (destinationId && mongoose.isValidObjectId(destinationId)) {
    const list = await Review.find({
      destination: destinationId,
      verificationStatus: { $ne: 'Rejected' },
    })
      .select('rating')
      .lean();
    if (list.length > 0) {
      const avg = Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(2));
      await Destination.findByIdAndUpdate(destinationId, { rating: avg, reviewCount: list.length });
    }
  }
  if (packageId && mongoose.isValidObjectId(packageId)) {
    const list = await Review.find({
      package: packageId,
      verificationStatus: { $ne: 'Rejected' },
    })
      .select('rating')
      .lean();
    if (list.length > 0) {
      const avg = Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(2));
      await Package.findByIdAndUpdate(packageId, { rating: avg, reviewsCount: list.length });
    }
  }
}

export const getReviews = asyncHandler(async (req, res) => {
  const { destinationId, packageId } = req.query;
  const filter = { verificationStatus: { $ne: 'Rejected' } };
  if (destinationId && mongoose.isValidObjectId(destinationId)) filter.destination = destinationId;
  if (packageId && mongoose.isValidObjectId(packageId)) filter.package = packageId;

  const reviews = await Review.find(filter).sort({ createdAt: -1 }).limit(50).lean();
  const stats = computeDistribution(reviews);
  sendSuccess(res, { message: 'Reviews retrieved', data: { reviews, stats } });
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('destination', 'name slug country')
    .populate('package', 'title slug destinationName')
    .sort({ createdAt: -1 })
    .lean();
  sendSuccess(res, { message: 'Your reviews retrieved', data: reviews });
});

export const createReview = asyncHandler(async (req, res) => {
  const { destinationId, packageId, bookingId, rating, title, comment, tripType, photos } = req.body;
  if (!destinationId && !packageId) throw new ApiError(400, 'Specify destinationId or packageId');

  let verified = false;
  if (bookingId) {
    const booking = await Booking.findById(bookingId);
    if (!booking || booking.user.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You can only attach your own booking to a review');
    }
    const duplicate = await Review.findOne({ user: req.user._id, booking: bookingId });
    if (duplicate) throw new ApiError(409, 'You have already submitted a review for this booking');
    verified = booking.status === 'Confirmed' || booking.status === 'Completed';
  }

  const review = await Review.create({
    user: req.user._id,
    destination: destinationId || undefined,
    package: packageId || undefined,
    booking: bookingId || null,
    authorName: req.user.name,
    rating,
    title,
    comment,
    tripType: tripType || 'Curated Journey',
    photos: photos || [],
    isVerified: verified,
    verificationStatus: verified ? 'Verified' : 'Pending',
  });

  await recalculateTargetStats({ destinationId, packageId });
  sendSuccess(res, { statusCode: 201, message: 'Review published', data: review });
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only edit your own reviews');
  }

  for (const field of ['rating', 'title', 'comment', 'photos']) {
    if (req.body[field] !== undefined) review[field] = req.body[field];
  }
  await review.save();
  await recalculateTargetStats({ destinationId: review.destination, packageId: review.package });
  sendSuccess(res, { message: 'Review updated', data: review });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete your own reviews');
  }

  const { destination, package: packageId } = review;
  await review.deleteOne();
  await recalculateTargetStats({ destinationId: destination, packageId });
  sendSuccess(res, { message: 'Review deleted' });
});
