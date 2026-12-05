import Package from '../models/Package.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { findDestinationBySlug, queryDestinations } from '../services/destinationService.js';

export const getDestinations = asyncHandler(async (req, res) => {
  const { items, meta } = await queryDestinations(req.query);
  sendSuccess(res, { message: 'Destinations retrieved', data: items, meta });
});

export const getDestinationBySlug = asyncHandler(async (req, res) => {
  const destination = await findDestinationBySlug(req.params.slug);
  if (!destination) throw new ApiError(404, 'Destination not found');

  const [relatedPackages, reviews] = await Promise.all([
    Package.find({ destination: destination._id, isAvailable: true }).limit(4).lean(),
    Review.find({ destination: destination._id }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  sendSuccess(res, {
    message: 'Destination retrieved',
    data: { ...destination, relatedPackages, reviews },
  });
});
