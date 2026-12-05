import Package from '../models/Package.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { findPackageBySlug, queryPackages } from '../services/packageService.js';

export const getPackages = asyncHandler(async (req, res) => {
  const { items, meta } = await queryPackages(req.query);
  sendSuccess(res, { message: 'Packages retrieved', data: items, meta });
});

export const getPackageBySlug = asyncHandler(async (req, res) => {
  const pkg = await findPackageBySlug(req.params.slug);
  if (!pkg) throw new ApiError(404, 'Package not found');

  const [relatedPackages, reviews] = await Promise.all([
    Package.find({ _id: { $ne: pkg._id }, isAvailable: true }).limit(3).lean(),
    Review.find({ package: pkg._id }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  sendSuccess(res, {
    message: 'Package retrieved',
    data: { ...pkg, relatedPackages, reviews },
  });
});
