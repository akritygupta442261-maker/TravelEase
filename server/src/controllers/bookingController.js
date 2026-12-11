import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';
import {
  calculateBookingPricing,
  canCancelBooking,
  generateBookingCode,
  generateTicketId,
} from '../services/bookingService.js';
import { issueRazorpayRefund } from '../services/paymentService.js';
import { seedIfEmpty } from '../utils/seedHelper.js';

export const createBooking = asyncHandler(async (req, res) => {
  const { packageId, departureDate, travelersCount, travelersInfo, leadContact, couponCode, saveForLater } =
    req.body;

  if ((await Package.countDocuments()) === 0) {
    await seedIfEmpty();
  }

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

  const expiresAt = saveForLater ? new Date(Date.now() + 48 * 60 * 60 * 1000) : null;

  const initialStatus = saveForLater ? 'PENDING_PAYMENT' : 'Pending';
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
    status: initialStatus,
    paymentStatus: 'Pending',
    expiresAt,
    statusHistory: [
      {
        status: initialStatus,
        note: saveForLater ? 'Saved booking for later payment' : 'Booking created and awaiting payment',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role || 'user',
        timestamp: new Date(),
      },
    ],
  });

  if (couponDoc && !saveForLater) {
    couponDoc.usedCount += 1;
    await couponDoc.save();
  }

  await logUserActivity({
    user: req.user,
    type: 'booking_created',
    targetType: 'booking',
    targetId: booking._id,
    targetSlug: pkg.slug,
    targetName: pkg.title,
    metadata: {
      bookingCode: booking.bookingCode,
      destinationName: pkg.destinationName,
      totalAmount: booking.pricing?.totalAmount || 0,
      travelersCount,
      savedForLater: Boolean(saveForLater),
    },
  });

  await booking.populate('package', 'title slug destinationName destinationSlug duration image cancellationPolicy price isAvailable');
  sendSuccess(res, {
    statusCode: 201,
    message: saveForLater
      ? 'Booking saved for later payment'
      : 'Booking created and awaiting payment confirmation',
    data: booking,
  });
});

export const updateMySavedBooking = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid booking identifier');
  }
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to update this booking');
  }
  if (booking.paymentStatus === 'Paid' || ['Confirmed', 'Cancelled', 'Completed'].includes(booking.status)) {
    throw new ApiError(400, 'Only unpaid saved bookings can be modified');
  }

  const pkg = await Package.findById(booking.package);
  if (!pkg || !pkg.isAvailable) {
    throw new ApiError(400, 'Selected travel package is no longer available');
  }

  const nextTravelersCount = req.body.travelersCount ?? booking.travelersCount;
  if (nextTravelersCount > pkg.maxTravelers) {
    throw new ApiError(400, `This package supports up to ${pkg.maxTravelers} travelers per booking`);
  }

  const couponToApply =
    req.body.couponCode !== undefined ? req.body.couponCode : booking.couponCode;

  let pricingResult;
  try {
    pricingResult = await calculateBookingPricing({
      unitPrice: pkg.price,
      travelersCount: nextTravelersCount,
      couponCode: couponToApply,
    });
  } catch {
    pricingResult = await calculateBookingPricing({
      unitPrice: pkg.price,
      travelersCount: nextTravelersCount,
      couponCode: null,
    });
  }

  if (req.body.departureDate) booking.departureDate = req.body.departureDate;
  booking.travelersCount = nextTravelersCount;
  if (req.body.travelersInfo) booking.travelersInfo = req.body.travelersInfo;
  if (req.body.leadContact) booking.leadContact = req.body.leadContact;
  booking.pricing = pricingResult.pricing;
  booking.couponCode = pricingResult.appliedCode;
  booking.status = 'PENDING_PAYMENT';
  await booking.save();

  await booking.populate('package', 'title slug destinationName destinationSlug duration image cancellationPolicy price isAvailable');
  sendSuccess(res, { message: 'Saved booking updated', data: booking });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const [bookings, payments] = await Promise.all([
    Booking.find({ user: req.user._id })
      .populate('package', 'title slug destinationName destinationSlug duration image cancellationPolicy price isAvailable')
      .sort({ createdAt: -1 }),
    Payment.find({ user: req.user._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const attemptsByBooking = new Map();
  payments.forEach((p) => {
    const key = String(p.booking);
    if (!attemptsByBooking.has(key)) attemptsByBooking.set(key, []);
    attemptsByBooking.get(key).push(p);
  });

  const enriched = [];
  for (const bkDoc of bookings) {
    const isConfirmedAndPaid =
      (bkDoc.status === 'Confirmed' || bkDoc.status === 'Completed') &&
      bkDoc.paymentStatus === 'Paid';
    if (isConfirmedAndPaid && !bkDoc.ticketId) {
      bkDoc.ticketId = generateTicketId();
      bkDoc.ticketIssuedAt = bkDoc.confirmedAt || bkDoc.updatedAt || new Date();
      await bkDoc.save();
    }
    const bk = bkDoc.toObject();
    enriched.push({
      ...bk,
      paymentAttempts: attemptsByBooking.get(String(bk._id)) || [],
    });
  }

  sendSuccess(res, { message: 'Booking history retrieved', data: enriched });
});

export const getBookingByCode = asyncHandler(async (req, res) => {
  const rawCode = String(req.params.code || '').trim();
  const query = mongoose.isValidObjectId(rawCode)
    ? { $or: [{ bookingCode: rawCode.toUpperCase() }, { _id: rawCode }] }
    : { bookingCode: rawCode.toUpperCase() };

  const booking = await Booking.findOne(query).populate(
    'package',
    'title slug destinationName destinationSlug duration image cancellationPolicy itinerary'
  );
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isOwner = booking.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this booking');
  }

  const isConfirmedAndPaid =
    (booking.status === 'Confirmed' || booking.status === 'Completed') &&
    booking.paymentStatus === 'Paid';
  if (isConfirmedAndPaid && !booking.ticketId) {
    booking.ticketId = generateTicketId();
    booking.ticketIssuedAt = booking.confirmedAt || booking.updatedAt || new Date();
    await booking.save();
  }

  sendSuccess(res, { message: 'Booking retrieved', data: booking });
});

export const verifyTicketById = asyncHandler(async (req, res) => {
  const ticketId = String(req.params.ticketId || '').trim().toUpperCase();
  if (!ticketId) throw new ApiError(400, 'Ticket ID is required');

  const booking = await Booking.findOne({ ticketId })
    .populate('package', 'title slug destinationName duration')
    .lean();

  if (!booking) {
    return sendSuccess(res, {
      message: 'Ticket not recognized',
      data: {
        valid: false,
        ticketId,
        reason: 'Ticket ID was not found in TravelEase records.',
      },
    });
  }

  const isCancelled = booking.status === 'Cancelled' || booking.paymentStatus === 'Refunded';
  const isPaid = booking.paymentStatus === 'Paid';
  const isConfirmed = booking.status === 'Confirmed' || booking.status === 'Completed';
  const valid = !isCancelled && isPaid && isConfirmed;

  let reason = 'Valid TravelEase confirmed digital ticket.';
  if (isCancelled) {
    reason = 'This booking has been cancelled. Ticket is invalid.';
  } else if (!isPaid || !isConfirmed) {
    reason = 'Payment is not completed or booking is not confirmed. Ticket is invalid.';
  }

  return sendSuccess(res, {
    message: valid ? 'Ticket verified' : 'Ticket is invalid',
    data: {
      valid,
      reason,
      ticketId: booking.ticketId,
      bookingCode: booking.bookingCode,
      bookingStatus: booking.status,
      paymentStatus: booking.paymentStatus,
      packageTitle: booking.package?.title || booking.destinationName,
      destinationName: booking.destinationName,
      departureDate: booking.departureDate,
      travelersCount: booking.travelersCount,
      customerName: booking.leadContact?.name || 'TravelEase Guest',
      issuedAt: booking.ticketIssuedAt || booking.confirmedAt || booking.createdAt,
      cancelledAt: booking.cancelledAt || null,
    },
  });
});

export const cancelMyBooking = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid booking identifier');
  }
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isOwner = booking.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to cancel this booking');
  }

  const eligibility = canCancelBooking(booking);
  if (!eligibility.allowed) throw new ApiError(400, eligibility.reason);

  booking.status = 'Cancelled';
  booking.cancellationReason = req.body.reason || 'Traveler requested cancellation';
  booking.cancelledAt = new Date();
  let refundNote = '';
  if (booking.paymentStatus === 'Paid') {
    const refundResult = await issueRazorpayRefund({
      paymentId: booking.razorpayPaymentId,
      amountInr: booking.pricing?.totalAmount || 0,
      notes: { bookingCode: booking.bookingCode, reason: booking.cancellationReason },
    });
    if (refundResult.refunded) {
      booking.paymentStatus = 'Refunded';
      booking.refundDetails = {
        status: 'Processed',
        refundId: refundResult.refundId,
        requestedAt: new Date(),
        processedAt: new Date(),
        note: refundResult.note,
      };
    } else {
      booking.refundDetails = {
        status: refundResult.status,
        refundId: null,
        requestedAt: new Date(),
        processedAt: null,
        note: refundResult.note,
      };
    }
    refundNote = ` (${refundResult.note})`;
  }
  booking.statusHistory.push({
    status: 'Cancelled',
    note: `${booking.cancellationReason}${refundNote}`,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role || 'user',
    timestamp: new Date(),
  });
  await booking.save();

  await logUserActivity({
    user: req.user,
    type: 'booking_cancelled',
    targetType: 'booking',
    targetId: booking._id,
    targetName: `${booking.bookingCode} (${booking.destinationName})`,
    metadata: { bookingCode: booking.bookingCode, reason: booking.cancellationReason },
  });

  sendSuccess(res, { message: 'Booking cancelled according to policy', data: booking });
});
