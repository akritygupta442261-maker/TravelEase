import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';
import {
  calculateBookingPricing,
  canCancelBooking,
  generateBookingCode,
} from '../services/bookingService.js';

export const createBooking = asyncHandler(async (req, res) => {
  const { packageId, departureDate, travelersCount, travelersInfo, leadContact, couponCode } =
    req.body;

  const pkg = mongoose.isValidObjectId(packageId)
    ? await Package.findById(packageId)
    : await Package.findOne({ slug: packageId });

  if (!pkg || !pkg.isAvailable) throw new ApiError(404, 'Selected travel package is unavailable');
  if (travelersCount > pkg.maxTravelers) {
    throw new ApiError(400, `This package supports up to ${pkg.maxTravelers} travelers per booking`);
  }

  const { pricing, appliedCode, couponDoc } = await calculateBookingPricing({
    unitPrice: pkg.price,
    travelersCount,
    couponCode,
  });

  const booking = await Booking.create({
    bookingCode: generateBookingCode(),
    user: req.user._id,
    package: pkg._id,
    destinationName: pkg.destinationName,
    departureDate,
    travelersCount,
    travelersInfo,
    leadContact,
    pricing,
    couponCode: appliedCode,
    status: 'Pending',
    paymentStatus: 'Pending',
  });

  if (couponDoc) {
    couponDoc.usedCount += 1;
    await couponDoc.save();
  }

  await logUserActivity({
    user: req.user,
    type: 'booking_started',
    targetType: 'booking',
    targetId: booking._id,
    targetSlug: pkg.slug,
    targetName: pkg.title,
    metadata: {
      bookingCode: booking.bookingCode,
      destinationName: pkg.destinationName,
      totalAmount: booking.pricing?.totalAmount || 0,
      travelersCount,
    },
  });

  await booking.populate('package', 'title slug destinationName duration image cancellationPolicy');
  sendSuccess(res, {
    statusCode: 201,
    message: 'Booking created and awaiting payment confirmation',
    data: booking,
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('package', 'title slug destinationName duration image cancellationPolicy')
    .sort({ createdAt: -1 })
    .lean();

  sendSuccess(res, { message: 'Booking history retrieved', data: bookings });
});

export const getBookingByCode = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ bookingCode: req.params.code.toUpperCase() }).populate(
    'package',
    'title slug destinationName duration image cancellationPolicy itinerary'
  );
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isOwner = booking.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this booking');
  }
  sendSuccess(res, { message: 'Booking retrieved', data: booking });
});

export const cancelMyBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isOwner = booking.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to cancel this booking');
  }

  const eligibility = canCancelBooking(booking);
  if (!eligibility.allowed) throw new ApiError(400, eligibility.reason);

  booking.status = 'Cancelled';
  if (booking.paymentStatus === 'Paid') booking.paymentStatus = 'Refunded';
  booking.cancellationReason = req.body.reason || 'Traveler requested cancellation';
  booking.cancelledAt = new Date();
  await booking.save();

  sendSuccess(res, { message: 'Booking cancelled according to policy', data: booking });
});
