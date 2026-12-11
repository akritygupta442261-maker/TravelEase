import mongoose from 'mongoose';
import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import Coupon from '../models/Coupon.js';
import Wishlist from '../models/Wishlist.js';
import UserActivity from '../models/UserActivity.js';
import SupportTicket from '../models/SupportTicket.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';
import { issueRazorpayRefund } from '../services/paymentService.js';
import { generateTicketId } from '../services/bookingService.js';

function toSlug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const VALID_BOOKING_TRANSITIONS = {
  Pending: ['Pending', 'PENDING_PAYMENT', 'Confirmed', 'Cancelled'],
  PENDING_PAYMENT: ['PENDING_PAYMENT', 'Pending', 'Confirmed', 'Cancelled'],
  Confirmed: ['Confirmed', 'Completed', 'Cancelled'],
  Completed: ['Completed'],
  Cancelled: ['Cancelled'],
};

function resolveDateRange(rangeKey = 'year') {
  const now = new Date();
  const end = now;
  let start;
  let prevStart;
  let useDaily = false;

  if (rangeKey === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    prevStart = new Date(start.getTime() - 7 * 24 * 60 * 60 * 1000);
    useDaily = true;
  } else if (rangeKey === '30d') {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    prevStart = new Date(start.getTime() - 30 * 24 * 60 * 60 * 1000);
    useDaily = true;
  } else if (rangeKey === '3m') {
    start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    prevStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  } else {
    // 'year' (This Year)
    start = new Date(now.getFullYear(), 0, 1);
    prevStart = new Date(now.getFullYear() - 1, 0, 1);
  }

  return { rangeKey, start, end, prevStart, useDaily };
}

function calcChangePct(current, previous) {
  if (!previous || previous <= 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export const getAdminOverview = asyncHandler(async (req, res) => {
  const rangeParam = ['7d', '30d', '3m', 'year'].includes(req.query.range)
    ? req.query.range
    : 'year';
  const { start, end, prevStart, useDaily } = resolveDateRange(rangeParam);

  const rangeFilter = { createdAt: { $gte: start, $lte: end } };
  const prevRangeFilter = { createdAt: { $gte: prevStart, $lt: start } };
  const dateFormat = useDaily ? '%Y-%m-%d' : '%Y-%m';

  const [
    totalUsers,
    usersInRange,
    prevUsersInRange,
    activeUsers,
    blockedUsers,
    totalDestinations,
    totalPackages,
    activePackages,
    totalBookings,
    prevTotalBookings,
    pendingBookings,
    prevPendingBookings,
    confirmedBookings,
    completedBookings,
    cancelledBookings,
    prevCancelledBookings,
    successfulPayments,
    pendingPayments,
    failedPayments,
    refundedPayments,
    totalReviews,
    pendingReviews,
    pendingSupportTickets,
    activeCoupons,
    revenueAgg,
    prevRevenueAgg,
    demoRevenueAgg,
    seriesAgg,
    popularDestinationsByBookings,
    popularDestinationsCatalog,
    popularPackages,
    recentBookings,
    recentTransactionsRaw,
    latestReviews,
    recentAdminActivities,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments(rangeFilter),
    User.countDocuments(prevRangeFilter),
    User.countDocuments({ isActive: { $ne: false } }),
    User.countDocuments({ isActive: false }),
    Destination.countDocuments(),
    Package.countDocuments(),
    Package.countDocuments({ isAvailable: { $ne: false } }),
    Booking.countDocuments(rangeFilter),
    Booking.countDocuments(prevRangeFilter),
    Booking.countDocuments({ ...rangeFilter, status: { $in: ['Pending', 'PENDING_PAYMENT'] } }),
    Booking.countDocuments({ ...prevRangeFilter, status: { $in: ['Pending', 'PENDING_PAYMENT'] } }),
    Booking.countDocuments({ ...rangeFilter, status: 'Confirmed' }),
    Booking.countDocuments({ ...rangeFilter, status: 'Completed' }),
    Booking.countDocuments({ ...rangeFilter, status: 'Cancelled' }),
    Booking.countDocuments({ ...prevRangeFilter, status: 'Cancelled' }),
    Booking.countDocuments({ ...rangeFilter, paymentStatus: 'Paid', status: { $ne: 'Cancelled' } }),
    Booking.countDocuments({ ...rangeFilter, paymentStatus: 'Pending', status: { $ne: 'Cancelled' } }),
    Booking.countDocuments({ ...rangeFilter, paymentStatus: 'Failed' }),
    Booking.countDocuments({ ...rangeFilter, paymentStatus: 'Refunded' }),
    Review.countDocuments(),
    Review.countDocuments({
      $or: [{ verificationStatus: 'Pending' }, { verificationStatus: { $exists: false }, isVerified: false }],
    }),
    SupportTicket.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
    Coupon.countDocuments({ isActive: true }),
    // Actual collected revenue strictly excludes Demo payments
    Booking.aggregate([
      {
        $match: {
          ...rangeFilter,
          paymentStatus: 'Paid',
          paymentMode: 'Razorpay',
          status: { $ne: 'Cancelled' },
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: '$pricing.totalAmount' } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          ...prevRangeFilter,
          paymentStatus: 'Paid',
          paymentMode: 'Razorpay',
          status: { $ne: 'Cancelled' },
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: '$pricing.totalAmount' } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          ...rangeFilter,
          paymentStatus: 'Paid',
          paymentMode: { $ne: 'Razorpay' },
          status: { $ne: 'Cancelled' },
        },
      },
      { $group: { _id: null, demoVolume: { $sum: '$pricing.totalAmount' } } },
    ]),
    Booking.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          bookings: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'Paid'] },
                    { $eq: ['$paymentMode', 'Razorpay'] },
                    { $ne: ['$status', 'Cancelled'] },
                  ],
                },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
          confirmed: { $sum: { $cond: [{ $eq: ['$status', 'Confirmed'] }, 1, 0] } },
          pending: {
            $sum: { $cond: [{ $in: ['$status', ['Pending', 'PENDING_PAYMENT']] }, 1, 0] },
          },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
          successfulPayments: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$paymentStatus', 'Paid'] }, { $ne: ['$status', 'Cancelled'] }] },
                1,
                0,
              ],
            },
          },
          pendingPayments: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$paymentStatus', 'Pending'] }, { $ne: ['$status', 'Cancelled'] }] },
                1,
                0,
              ],
            },
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 31 },
    ]),
    Booking.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: '$destinationName',
          bookings: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'Paid'] },
                    { $eq: ['$paymentMode', 'Razorpay'] },
                    { $ne: ['$status', 'Cancelled'] },
                  ],
                },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
        },
      },
      { $sort: { bookings: -1, revenue: -1 } },
      { $limit: 6 },
    ]),
    Destination.find().sort({ reviewCount: -1, rating: -1 }).limit(5).select('name country slug startingPrice rating reviewCount isFeatured image').lean(),
    Package.find().sort({ reviewsCount: -1, rating: -1 }).limit(5).select('title destinationName slug price rating reviewsCount isTrending isAvailable image').lean(),
    Booking.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email').populate('package', 'title').lean(),
    Booking.find({
      $or: [
        { paymentStatus: { $in: ['Paid', 'Failed', 'Refunded'] } },
        { razorpayOrderId: { $ne: null } },
      ],
    })
      .sort({ updatedAt: -1 })
      .limit(6)
      .populate('user', 'name email')
      .populate('package', 'title')
      .select('bookingCode user leadContact package destinationName pricing paymentMode paymentStatus razorpayPaymentId status refundDetails confirmedAt updatedAt createdAt')
      .lean(),
    Review.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('destination', 'name country')
      .populate('package', 'title')
      .lean(),
    UserActivity.find({
      $or: [{ actorRole: 'admin' }, { type: /^admin_/ }],
    })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('user', 'name email')
      .lean(),
  ]);

  const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
  const prevRevenue = prevRevenueAgg[0]?.totalRevenue || 0;
  const demoRevenueVolume = demoRevenueAgg[0]?.demoVolume || 0;

  const statusTotal = Math.max(1, confirmedBookings + pendingBookings + completedBookings + cancelledBookings);
  const statusDistribution = [
    {
      status: 'Confirmed',
      count: confirmedBookings,
      percentage: totalBookings ? Number(((confirmedBookings / statusTotal) * 100).toFixed(1)) : 0,
    },
    {
      status: 'Pending',
      count: pendingBookings,
      percentage: totalBookings ? Number(((pendingBookings / statusTotal) * 100).toFixed(1)) : 0,
    },
    {
      status: 'Completed',
      count: completedBookings,
      percentage: totalBookings ? Number(((completedBookings / statusTotal) * 100).toFixed(1)) : 0,
    },
    {
      status: 'Cancelled',
      count: cancelledBookings,
      percentage: totalBookings ? Number(((cancelledBookings / statusTotal) * 100).toFixed(1)) : 0,
    },
  ];

  const recentTransactions = recentTransactionsRaw.map((b) => ({
    _id: b._id,
    bookingCode: b.bookingCode,
    transactionId: b.razorpayPaymentId || '—',
    customerName: b.leadContact?.name || b.user?.name || 'Guest',
    packageTitle: b.package?.title || b.destinationName,
    amount: b.pricing?.totalAmount || 0,
    paymentMode: b.paymentMode || 'Demo',
    paymentStatus: b.paymentStatus || 'Pending',
    refundStatus:
      b.refundDetails?.status && b.refundDetails.status !== 'None'
        ? b.refundDetails.status
        : b.paymentStatus === 'Refunded'
        ? 'Processed'
        : b.status === 'Cancelled' && b.paymentStatus === 'Paid'
        ? 'Refund Required'
        : 'None',
    date: b.confirmedAt || b.updatedAt || b.createdAt,
  }));

  sendSuccess(res, {
    message: 'Admin dashboard statistics retrieved',
    data: {
      range: rangeParam,
      stats: {
        totalUsers,
        usersInRange,
        activeUsers,
        blockedUsers,
        totalDestinations,
        totalPackages,
        activePackages,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        completedBookings,
        cancelledBookings,
        successfulPayments,
        pendingPayments,
        failedPayments,
        refundedPayments,
        totalReviews,
        pendingReviews,
        pendingSupportTickets,
        activeCoupons,
        totalRevenue,
        demoRevenueVolume,
        comparisons: {
          revenueChangePct: calcChangePct(totalRevenue, prevRevenue),
          bookingsChangePct: calcChangePct(totalBookings, prevTotalBookings),
          usersChangePct: calcChangePct(usersInRange, prevUsersInRange),
          pendingChangePct: calcChangePct(pendingBookings, prevPendingBookings),
          cancelledChangePct: calcChangePct(cancelledBookings, prevCancelledBookings),
        },
      },
      monthlyTrends: seriesAgg.map((m) => ({
        month: m._id,
        label: m._id,
        bookings: m.bookings,
        revenue: m.revenue,
        confirmed: m.confirmed,
        pending: m.pending,
        completed: m.completed,
        cancelled: m.cancelled,
        successfulPayments: m.successfulPayments,
        pendingPayments: m.pendingPayments,
        failedPayments: m.failedPayments,
      })),
      statusDistribution,
      popularDestinationsRanked: popularDestinationsByBookings.map((d) => ({
        name: d._id || 'Unknown Destination',
        bookings: d.bookings,
        revenue: d.revenue,
      })),
      popularDestinations: popularDestinationsCatalog,
      popularPackages,
      recentBookings,
      recentTransactions,
      latestReviews,
      recentAdminActivities,
    },
  });
});

export const adminCreateDestination = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.slug = payload.slug ? toSlug(payload.slug) : toSlug(`${payload.name}-${payload.country}`);
  payload.overview = payload.overview?.length ? payload.overview : [payload.shortDescription];
  if (!payload.gallery?.length && payload.image) payload.gallery = [payload.image];
  const destination = await Destination.create(payload);
  await logUserActivity({
    user: req.user,
    type: 'admin_destination_updated',
    targetType: 'destination',
    targetId: destination._id,
    targetSlug: destination.slug,
    targetName: `Created destination: ${destination.name}`,
  });
  sendSuccess(res, { statusCode: 201, message: 'Destination created', data: destination });
});

export const adminUpdateDestination = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (payload.shortDescription && !payload.overview) {
    payload.overview = [payload.shortDescription];
  }
  const destination = await Destination.findByIdAndUpdate(req.params.id, { $set: payload }, { new: true, runValidators: true });
  if (!destination) throw new ApiError(404, 'Destination not found');
  await logUserActivity({
    user: req.user,
    type: 'admin_destination_updated',
    targetType: 'destination',
    targetId: destination._id,
    targetSlug: destination.slug,
    targetName: `Updated destination: ${destination.name}`,
  });
  sendSuccess(res, { message: 'Destination updated', data: destination });
});

export const adminDeleteDestination = asyncHandler(async (req, res) => {
  const destination = await Destination.findByIdAndDelete(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found');
  await logUserActivity({
    user: req.user,
    type: 'admin_destination_updated',
    targetType: 'destination',
    targetId: destination._id,
    targetSlug: destination.slug,
    targetName: `Deleted destination: ${destination.name}`,
  });
  sendSuccess(res, { message: 'Destination deleted' });
});

export const adminGetPackages = asyncHandler(async (_req, res) => {
  const [packages, bookingCounts] = await Promise.all([
    Package.find().sort({ createdAt: -1 }).populate('destination', 'name country slug').lean(),
    Booking.aggregate([
      {
        $group: {
          _id: '$package',
          bookingsCount: { $sum: 1 },
          confirmedBookingsCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['Confirmed', 'Completed']] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const countsMap = new Map(bookingCounts.map((b) => [String(b._id), b]));
  const enriched = packages.map((pkg) => {
    const counts = countsMap.get(String(pkg._id)) || { bookingsCount: 0, confirmedBookingsCount: 0 };
    return {
      ...pkg,
      bookingsCount: counts.bookingsCount,
      confirmedBookingsCount: counts.confirmedBookingsCount,
    };
  });

  sendSuccess(res, { message: 'All packages retrieved', data: enriched });
});

export const adminCreatePackage = asyncHandler(async (req, res) => {
  const dest = await Destination.findById(req.body.destination);
  if (!dest) throw new ApiError(404, 'Referenced destination not found');
  let slug = req.body.slug ? toSlug(req.body.slug) : toSlug(req.body.title);
  if (await Package.exists({ slug })) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }
  const payload = {
    ...req.body,
    slug,
    destinationName: `${dest.name}, ${dest.country}`,
    destinationSlug: dest.slug,
  };
  const pkg = await Package.create(payload);
  await logUserActivity({
    user: req.user,
    type: 'admin_package_updated',
    targetType: 'package',
    targetId: pkg._id,
    targetSlug: pkg.slug,
    targetName: `Created package: ${pkg.title}`,
  });
  sendSuccess(res, { statusCode: 201, message: 'Package created', data: pkg });
});

export const adminUpdatePackage = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (payload.destination) {
    const dest = await Destination.findById(payload.destination);
    if (!dest) throw new ApiError(404, 'Referenced destination not found');
    payload.destinationName = `${dest.name}, ${dest.country}`;
    payload.destinationSlug = dest.slug;
  }
  const pkg = await Package.findByIdAndUpdate(req.params.id, { $set: payload }, { new: true, runValidators: true });
  if (!pkg) throw new ApiError(404, 'Package not found');
  await logUserActivity({
    user: req.user,
    type: 'admin_package_updated',
    targetType: 'package',
    targetId: pkg._id,
    targetSlug: pkg.slug,
    targetName: `Updated package: ${pkg.title}`,
  });
  sendSuccess(res, { message: 'Package updated', data: pkg });
});

export const adminDeletePackage = asyncHandler(async (req, res) => {
  const pkg = await Package.findByIdAndDelete(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  await logUserActivity({
    user: req.user,
    type: 'admin_package_updated',
    targetType: 'package',
    targetId: pkg._id,
    targetSlug: pkg.slug,
    targetName: `Deleted package: ${pkg.title}`,
  });
  sendSuccess(res, { message: 'Package deleted' });
});

export const adminGetBookings = asyncHandler(async (_req, res) => {
  const bookings = await Booking.find()
    .sort({ createdAt: -1 })
    .populate('user', 'name email phone')
    .populate('package', 'title slug destinationName duration image price')
    .lean();
  sendSuccess(res, { message: 'All bookings retrieved', data: bookings });
});

export const adminUpdateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const previousStatus = booking.status;
  const nextStatus = req.body.status;
  const reason = (req.body.reason || '').trim();
  const allowedNext = VALID_BOOKING_TRANSITIONS[booking.status] || ['Pending', 'PENDING_PAYMENT', 'Confirmed', 'Cancelled', 'Completed'];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(400, `Cannot transition booking from ${booking.status} to ${nextStatus}`);
  }
  if (nextStatus === 'Completed' && booking.paymentStatus !== 'Paid') {
    throw new ApiError(400, 'Booking cannot be marked Completed before payment is Paid');
  }
  if (nextStatus === 'Cancelled' && !reason && !booking.cancellationReason) {
    throw new ApiError(400, 'Please provide a cancellation reason');
  }

  booking.status = nextStatus;
  if (nextStatus === 'Confirmed' && !booking.confirmedAt) {
    booking.confirmedAt = new Date();
  }
  if (nextStatus === 'Confirmed' && booking.paymentStatus === 'Paid') {
    booking.expiresAt = null;
    booking.ticketId = booking.ticketId || generateTicketId();
    booking.ticketIssuedAt = booking.ticketIssuedAt || new Date();
  }

  let historyNote = reason || `Status updated from ${previousStatus} to ${nextStatus}`;

  if (nextStatus === 'Cancelled') {
    booking.cancelledAt = booking.cancelledAt || new Date();
    booking.cancellationReason = reason || booking.cancellationReason || 'Cancelled by administrator';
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
      historyNote = `${booking.cancellationReason} (${refundResult.note})`;
    }
  }

  booking.statusHistory.push({
    status: nextStatus,
    note: historyNote,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: 'admin',
    timestamp: new Date(),
  });

  await booking.save();
  await booking.populate('user', 'name email phone');
  await booking.populate('package', 'title slug destinationName duration image price');

  await logUserActivity({
    user: req.user,
    type: 'admin_booking_updated',
    targetType: 'booking',
    targetId: booking._id,
    targetName: `Booking ${booking.bookingCode}: ${previousStatus} -> ${nextStatus}`,
    metadata: { bookingCode: booking.bookingCode, previousStatus, nextStatus, reason: booking.cancellationReason },
  });

  sendSuccess(res, { message: 'Booking status updated', data: booking });
});

export const adminGetUsers = asyncHandler(async (req, res) => {
  const { search = '', role = 'all', status = 'all' } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, bookingStats] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).lean(),
    Booking.aggregate([
      {
        $group: {
          _id: '$user',
          bookingsCount: { $sum: 1 },
          totalSpent: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$paymentStatus', 'Paid'] }, { $ne: ['$status', 'Cancelled'] }] },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const statsMap = new Map(bookingStats.map((s) => [String(s._id), s]));
  const enriched = users.map((u) => {
    const stats = statsMap.get(String(u._id)) || { bookingsCount: 0, totalSpent: 0 };
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      phone: u.phone || '',
      preferredCurrency: u.preferredCurrency || 'INR',
      isActive: u.isActive !== false,
      blockedAt: u.blockedAt || null,
      blockedReason: u.blockedReason || '',
      lastLoginAt: u.lastLoginAt || null,
      createdAt: u.createdAt,
      bookingsCount: stats.bookingsCount,
      totalSpent: stats.totalSpent,
    };
  });

  sendSuccess(res, { message: 'Users retrieved', data: enriched });
});

export const adminUpdateUser = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) throw new ApiError(404, 'User not found');

  if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot block your own administrator account');
  }

  if (targetUser.role === 'admin' && req.body.isActive === false) {
    const remainingAdmins = await User.countDocuments({
      _id: { $ne: targetUser._id },
      role: 'admin',
      isActive: { $ne: false },
    });
    if (remainingAdmins === 0) {
      throw new ApiError(400, 'Cannot block the last active administrator');
    }
  }

  const updateFields = {};
  if (req.body.role !== undefined) updateFields.role = req.body.role;
  if (req.body.isActive !== undefined) {
    updateFields.isActive = req.body.isActive;
    if (req.body.isActive === false) {
      updateFields.blockedAt = new Date();
      updateFields.blockedReason = (req.body.reason || '').trim();
      updateFields.blockedBy = req.user._id;
    } else {
      updateFields.blockedAt = null;
      updateFields.blockedReason = '';
      updateFields.blockedBy = null;
    }
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $set: updateFields },
    { new: true, runValidators: true }
  );

  const eventType =
    req.body.isActive === false
      ? 'admin_user_blocked'
      : req.body.isActive === true
      ? 'admin_user_unblocked'
      : 'admin_user_updated';

  await logUserActivity({
    user: req.user,
    type: eventType,
    targetType: 'user',
    targetId: user._id,
    targetName:
      req.body.isActive === false
        ? `Blocked user ${user.email}`
        : req.body.isActive === true
        ? `Unblocked user ${user.email}`
        : `Updated user ${user.email}`,
    metadata: {
      isActive: user.isActive,
      reason: updateFields.blockedReason || '',
    },
  });

  sendSuccess(res, {
    message:
      req.body.isActive === false
        ? 'User blocked successfully'
        : req.body.isActive === true
        ? 'User unblocked successfully'
        : 'User updated',
    data: user,
  });
});

export const adminGetPayments = asyncHandler(async (req, res) => {
  const { status = 'all' } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.paymentStatus = status;

  const [bookings, paymentAttempts] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate('package', 'title destinationName')
      .select('bookingCode user leadContact package destinationName pricing paymentMode paymentMethod paymentNotes paymentStatus razorpayOrderId razorpayPaymentId status cancelledAt cancellationReason refundDetails confirmedAt createdAt updatedAt')
      .lean(),
    Payment.find().sort({ createdAt: -1 }).lean(),
  ]);

  const attemptsMap = new Map();
  paymentAttempts.forEach((p) => {
    const key = String(p.booking);
    if (!attemptsMap.has(key)) attemptsMap.set(key, []);
    attemptsMap.get(key).push(p);
  });

  const records = bookings.map((b) => {
    const attempts = attemptsMap.get(String(b._id)) || [];
    const latestAttempt = attempts[0] || null;
    const isLive = b.paymentMode === 'Razorpay' || latestAttempt?.paymentMode === 'LIVE';
    const refundStatus =
      b.refundDetails?.status && b.refundDetails.status !== 'None'
        ? b.refundDetails.status
        : b.paymentStatus === 'Refunded'
        ? 'Processed'
        : b.status === 'Cancelled' && b.paymentStatus === 'Paid'
        ? 'Refund Required'
        : 'None';

    return {
      _id: b._id,
      bookingCode: b.bookingCode,
      customerName: b.leadContact?.name || b.user?.name || 'Guest',
      customerEmail: b.leadContact?.email || b.user?.email || '',
      packageTitle: b.package?.title || b.destinationName,
      destinationName: b.destinationName,
      amount: b.pricing?.totalAmount || 0,
      discountAmount: b.pricing?.discountAmount || 0,
      currency: b.pricing?.currency || 'INR',
      paymentMode: isLive ? 'LIVE' : 'DEMO',
      paymentMethod:
        b.paymentMethod ||
        latestAttempt?.paymentMethod ||
        (isLive ? 'Razorpay' : 'Demo QR'),
      paymentStatus: b.paymentStatus || 'Pending',
      normalizedStatus:
        b.paymentStatus === 'Paid'
          ? 'SUCCESS'
          : b.paymentStatus === 'Failed'
          ? 'FAILED'
          : b.paymentStatus === 'Refunded'
          ? 'REFUNDED'
          : 'PENDING',
      refundStatus,
      refundId: b.refundDetails?.refundId || null,
      refundNote: b.refundDetails?.note || '',
      adminNotes: b.paymentNotes || latestAttempt?.adminNotes || '',
      orderRef: b.razorpayOrderId || latestAttempt?.orderId || '—',
      transactionRef: b.razorpayPaymentId || latestAttempt?.transactionId || '—',
      bookingStatus: b.status,
      cancellationReason: b.cancellationReason || '',
      cancelledAt: b.cancelledAt || null,
      paymentDate: b.confirmedAt || latestAttempt?.createdAt || b.updatedAt || b.createdAt,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      attempts,
    };
  });

  const summary = {
    totalRecords: records.length,
    paidCount: records.filter((r) => r.paymentStatus === 'Paid' && r.bookingStatus !== 'Cancelled').length,
    pendingCount: records.filter((r) => r.paymentStatus === 'Pending' && r.bookingStatus !== 'Cancelled').length,
    failedCount: records.filter((r) => r.paymentStatus === 'Failed').length,
    refundedCount: records.filter((r) => r.paymentStatus === 'Refunded').length,
    refundDueCount: records.filter((r) => r.refundStatus === 'Refund Required').length,
    // Strict rule: Demo payments do not count as real collected revenue
    collectedRevenue: records
      .filter((r) => r.paymentStatus === 'Paid' && r.paymentMode === 'LIVE' && r.bookingStatus !== 'Cancelled')
      .reduce((acc, r) => acc + r.amount, 0),
    demoVolume: records
      .filter((r) => r.paymentStatus === 'Paid' && r.paymentMode === 'DEMO' && r.bookingStatus !== 'Cancelled')
      .reduce((acc, r) => acc + r.amount, 0),
    refundedAmount: records
      .filter((r) => r.paymentStatus === 'Refunded' && r.paymentMode === 'LIVE')
      .reduce((acc, r) => acc + r.amount, 0),
    refundDueAmount: records
      .filter((r) => r.refundStatus === 'Refund Required')
      .reduce((acc, r) => acc + r.amount, 0),
  };

  sendSuccess(res, { message: 'Payment records retrieved', data: { records, summary } });
});

export const adminUpdatePaymentNote = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId);
  if (!booking) throw new ApiError(404, 'Booking payment record not found');

  const note = (req.body.note || '').trim();
  booking.paymentNotes = note;
  await booking.save();

  await Payment.updateMany({ booking: booking._id }, { $set: { adminNotes: note } });

  await logUserActivity({
    user: req.user,
    type: 'admin_payment_note_updated',
    targetType: 'payment',
    targetId: booking._id,
    targetName: `Updated payment note for ${booking.bookingCode}`,
    metadata: { bookingCode: booking.bookingCode, note },
  });

  sendSuccess(res, {
    message: 'Internal payment note saved',
    data: { bookingId: booking._id, bookingCode: booking.bookingCode, adminNotes: note },
  });
});

export const adminGetActivities = asyncHandler(async (_req, res) => {
  const [recentEvents, recentLoginsUsers, wishlists, incompleteBookings] = await Promise.all([
    UserActivity.find().sort({ createdAt: -1 }).limit(300).populate('user', 'name email role').lean(),
    User.find({ lastLoginAt: { $ne: null } })
      .sort({ lastLoginAt: -1 })
      .limit(20)
      .select('name email role lastLoginAt isActive createdAt')
      .lean(),
    Wishlist.find()
      .sort({ updatedAt: -1 })
      .limit(25)
      .populate('user', 'name email')
      .populate('destinations', 'name country slug')
      .populate('packages', 'title slug')
      .lean(),
    Booking.find({
      paymentStatus: { $in: ['Pending', 'Failed'] },
      status: { $ne: 'Cancelled' },
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('user', 'name email')
      .populate('package', 'title slug destinationName')
      .lean(),
  ]);

  const events = recentEvents.map((e) => ({
    ...e,
    actorRole: e.actorRole || e.user?.role || (String(e.type || '').startsWith('admin_') ? 'admin' : 'user'),
  }));

  const recentLogins = events.filter((e) => e.type === 'login' || e.type === 'register');
  const searchedDestinations = events.filter((e) => e.type === 'search');
  const viewedDestinations = events.filter((e) => e.type === 'destination_view');
  const packageSelections = events.filter((e) => e.type === 'package_view');
  const wishlistActivities = events.filter(
    (e) => e.type === 'wishlist_add' || e.type === 'wishlist_remove'
  );
  const bookingStartedEvents = events.filter(
    (e) => e.type === 'booking_started' || e.type === 'booking_created' || e.type === 'booking_cancelled'
  );
  const adminActions = events.filter((e) => e.actorRole === 'admin' || String(e.type).startsWith('admin_'));
  const paymentEvents = events.filter((e) => e.type === 'payment_completed' || e.type === 'payment_failed');

  sendSuccess(res, {
    message: 'User activity retrieved',
    data: {
      summary: {
        totalEvents: events.length,
        loginCount: recentLogins.length || recentLoginsUsers.length,
        searchCount: searchedDestinations.length,
        destinationViewCount: viewedDestinations.length,
        packageViewCount: packageSelections.length,
        wishlistEventCount: wishlistActivities.length,
        incompleteBookingsCount: incompleteBookings.length,
        paymentEventsCount: paymentEvents.length,
        adminActionsCount: adminActions.length,
      },
      events,
      recentLogins,
      recentLoginsUsers,
      searchedDestinations,
      viewedDestinations,
      packageSelections,
      wishlistActivities,
      wishlists,
      incompleteBookings,
      bookingStartedEvents,
    },
  });
});

export const adminGetAnalytics = asyncHandler(async (_req, res) => {
  const [
    destinations,
    packages,
    bookingDestAgg,
    bookingPkgAgg,
    bookingTrendAgg,
    bookingStatusAgg,
    paymentModeAgg,
    revenueSummaryAgg,
    activityTypeAgg,
    destViewAgg,
    pkgViewAgg,
    wishlistDocs,
  ] = await Promise.all([
    Destination.find().select('name country slug startingPrice rating reviewCount isFeatured').lean(),
    Package.find().select('title slug destinationName category price rating reviewsCount isTrending isAvailable').lean(),
    Booking.aggregate([
      {
        $group: {
          _id: '$destinationName',
          bookings: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'Paid'] },
                    { $eq: ['$paymentMode', 'Razorpay'] },
                    { $ne: ['$status', 'Cancelled'] },
                  ],
                },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
        },
      },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: '$package',
          bookings: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'Paid'] },
                    { $eq: ['$paymentMode', 'Razorpay'] },
                    { $ne: ['$status', 'Cancelled'] },
                  ],
                },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
        },
      },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          bookings: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'Paid'] },
                    { $eq: ['$paymentMode', 'Razorpay'] },
                    { $ne: ['$status', 'Cancelled'] },
                  ],
                },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { paymentStatus: 'Paid', status: { $ne: 'Cancelled' } } },
      { $group: { _id: '$paymentMode', count: { $sum: 1 }, revenue: { $sum: '$pricing.totalAmount' } } },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          grossPaidRevenue: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$paymentStatus', 'Paid'] }, { $ne: ['$status', 'Cancelled'] }] },
                '$pricing.totalAmount',
                0,
              ],
            },
          },
          totalDiscounts: { $sum: '$pricing.discountAmount' },
          refundedAmount: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Refunded'] }, '$pricing.totalAmount', 0] },
          },
          paidBookings: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] },
          },
        },
      },
    ]),
    UserActivity.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
    UserActivity.aggregate([
      { $match: { type: 'destination_view' } },
      { $group: { _id: '$targetSlug', name: { $first: '$targetName' }, views: { $sum: 1 } } },
    ]),
    UserActivity.aggregate([
      { $match: { type: 'package_view' } },
      { $group: { _id: '$targetSlug', title: { $first: '$targetName' }, views: { $sum: 1 } } },
    ]),
    Wishlist.find().select('destinations packages').lean(),
  ]);

  const wishlistDestCounts = new Map();
  const wishlistPkgCounts = new Map();
  wishlistDocs.forEach((w) => {
    (w.destinations || []).forEach((id) => {
      const k = String(id);
      wishlistDestCounts.set(k, (wishlistDestCounts.get(k) || 0) + 1);
    });
    (w.packages || []).forEach((id) => {
      const k = String(id);
      wishlistPkgCounts.set(k, (wishlistPkgCounts.get(k) || 0) + 1);
    });
  });

  const destBookingMap = new Map(bookingDestAgg.map((d) => [d._id, d]));
  const destViewMap = new Map(destViewAgg.map((d) => [d._id, d.views]));
  const pkgBookingMap = new Map(bookingPkgAgg.map((p) => [String(p._id), p]));
  const pkgViewMap = new Map(pkgViewAgg.map((p) => [p._id, p.views]));

  const popularDestinations = destinations
    .map((d) => {
      const b = destBookingMap.get(`${d.name}, ${d.country}`) || { bookings: 0, revenue: 0 };
      const views = destViewMap.get(d.slug) || 0;
      const saves = wishlistDestCounts.get(String(d._id)) || 0;
      return {
        _id: d._id,
        name: d.name,
        country: d.country,
        slug: d.slug,
        rating: d.rating,
        reviewCount: d.reviewCount,
        views,
        saves,
        bookings: b.bookings,
        revenue: b.revenue,
      };
    })
    .sort((a, b) => b.bookings * 5 + b.views * 2 + b.saves * 2 + b.rating - (a.bookings * 5 + a.views * 2 + a.saves * 2 + a.rating))
    .slice(0, 6);

  const mostViewedPackages = packages
    .map((p) => {
      const b = pkgBookingMap.get(String(p._id)) || { bookings: 0, revenue: 0 };
      const views = pkgViewMap.get(p.slug) || 0;
      const saves = wishlistPkgCounts.get(String(p._id)) || 0;
      return {
        _id: p._id,
        title: p.title,
        slug: p.slug,
        destinationName: p.destinationName,
        category: p.category,
        price: p.price,
        rating: p.rating,
        views,
        saves,
        bookings: b.bookings,
        revenue: b.revenue,
      };
    })
    .sort((a, b) => b.views * 3 + b.bookings * 5 + b.rating - (a.views * 3 + a.bookings * 5 + a.rating))
    .slice(0, 6);

  const rev = revenueSummaryAgg[0] || {
    totalBookings: 0,
    grossPaidRevenue: 0,
    totalDiscounts: 0,
    refundedAmount: 0,
    paidBookings: 0,
  };

  sendSuccess(res, {
    message: 'Admin analytics retrieved',
    data: {
      popularDestinations,
      mostViewedPackages,
      bookingTrends: bookingTrendAgg.map((t) => ({ month: t._id, bookings: t.bookings, revenue: t.revenue })),
      bookingStatusBreakdown: bookingStatusAgg.map((s) => ({ status: s._id, count: s.count })),
      paymentModeBreakdown: paymentModeAgg.map((m) => ({ mode: m._id || 'Demo', count: m.count, revenue: m.revenue })),
      revenueReport: {
        ...rev,
        averageOrderValue: rev.paidBookings > 0 ? Math.round(rev.grossPaidRevenue / rev.paidBookings) : 0,
      },
      activitySummary: activityTypeAgg.map((a) => ({ type: a._id, count: a.count })),
    },
  });
});

async function syncReviewTargetRatings({ destinationId, packageId }) {
  if (destinationId && mongoose.isValidObjectId(destinationId)) {
    const list = await Review.find({
      destination: destinationId,
      verificationStatus: { $ne: 'Rejected' },
    })
      .select('rating')
      .lean();
    const avg = list.length ? Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(2)) : 4.9;
    await Destination.findByIdAndUpdate(destinationId, { rating: avg, reviewCount: list.length });
  }
  if (packageId && mongoose.isValidObjectId(packageId)) {
    const list = await Review.find({
      package: packageId,
      verificationStatus: { $ne: 'Rejected' },
    })
      .select('rating')
      .lean();
    const avg = list.length ? Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(2)) : 4.9;
    await Package.findByIdAndUpdate(packageId, { rating: avg, reviewsCount: list.length });
  }
}

export const adminGetReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .sort({ createdAt: -1 })
    .populate('destination', 'name country')
    .populate('package', 'title')
    .lean();
  const normalized = reviews.map((r) => ({
    ...r,
    verificationStatus: r.verificationStatus || (r.isVerified ? 'Verified' : 'Pending'),
  }));
  sendSuccess(res, { message: 'Reviews retrieved', data: normalized });
});

export const adminModerateReview = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const updateFields = {
    verificationStatus: status,
    isVerified: status === 'Verified',
    moderatedAt: new Date(),
    moderatedBy: req.user._id,
  };
  if (note !== undefined) updateFields.moderationNote = note;

  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { $set: updateFields },
    { new: true }
  )
    .populate('destination', 'name country')
    .populate('package', 'title');
  if (!review) throw new ApiError(404, 'Review not found');

  await syncReviewTargetRatings({ destinationId: review.destination?._id || review.destination, packageId: review.package?._id || review.package });
  await logUserActivity({
    user: req.user,
    type: 'admin_review_moderated',
    targetType: 'review',
    targetId: review._id,
    targetName: `Review by ${review.authorName || review.get?.('author') || 'Traveler'} marked ${status}`,
    metadata: { status, note },
  });

  sendSuccess(res, { message: `Review marked ${status}`, data: review });
});

export const adminDeleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  await syncReviewTargetRatings({ destinationId: review.destination, packageId: review.package });
  await logUserActivity({
    user: req.user,
    type: 'admin_review_moderated',
    targetType: 'review',
    targetId: review._id,
    targetName: `Deleted review by ${review.authorName}`,
  });
  sendSuccess(res, { message: 'Review removed' });
});

export const adminGetSupportTickets = asyncHandler(async (_req, res) => {
  const tickets = await SupportTicket.find()
    .sort({ updatedAt: -1 })
    .populate('user', 'name email')
    .lean();
  sendSuccess(res, { message: 'Support tickets retrieved', data: tickets });
});

export const adminUpdateSupportStatus = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw new ApiError(404, 'Support ticket not found');
  const prevStatus = ticket.status;
  ticket.status = req.body.status;
  await ticket.save();

  await logUserActivity({
    user: req.user,
    type: 'admin_support_updated',
    targetType: 'support',
    targetId: ticket._id,
    targetName: `Ticket ${ticket.ticketCode}: ${prevStatus} -> ${ticket.status}`,
    metadata: { ticketCode: ticket.ticketCode, status: ticket.status },
  });

  await ticket.populate('user', 'name email');
  sendSuccess(res, { message: 'Support ticket status updated', data: ticket });
});

export const adminReplySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw new ApiError(404, 'Support ticket not found');

  ticket.replies.push({
    senderRole: 'admin',
    senderId: req.user._id,
    senderName: req.user.name,
    message: req.body.message,
  });
  ticket.lastRepliedAt = new Date();
  if (req.body.status) {
    ticket.status = req.body.status;
  } else if (ticket.status === 'Open') {
    ticket.status = 'In Progress';
  }
  await ticket.save();

  await logUserActivity({
    user: req.user,
    type: 'admin_support_updated',
    targetType: 'support',
    targetId: ticket._id,
    targetName: `Replied to ticket ${ticket.ticketCode}`,
    metadata: { ticketCode: ticket.ticketCode, status: ticket.status },
  });

  await ticket.populate('user', 'name email');
  sendSuccess(res, { message: 'Reply sent', data: ticket });
});

export const adminGetCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  sendSuccess(res, { message: 'Coupons retrieved', data: coupons });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({ ...req.body, code: req.body.code.toUpperCase(), expiresAt: new Date(req.body.expiresAt) });
  await logUserActivity({
    user: req.user,
    type: 'admin_coupon_updated',
    targetType: 'coupon',
    targetId: coupon._id,
    targetName: `Created coupon: ${coupon.code}`,
  });
  sendSuccess(res, { statusCode: 201, message: 'Coupon created', data: coupon });
});

export const adminToggleCoupon = asyncHandler(async (req, res) => {
  const existing = await Coupon.findById(req.params.id).select('isActive code').lean();
  if (!existing) throw new ApiError(404, 'Coupon not found');
  const coupon = await Coupon.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive: !existing.isActive } },
    { new: true }
  );
  await logUserActivity({
    user: req.user,
    type: 'admin_coupon_updated',
    targetType: 'coupon',
    targetId: coupon._id,
    targetName: `${coupon.isActive ? 'Activated' : 'Paused'} coupon: ${coupon.code}`,
  });
  sendSuccess(res, { message: 'Coupon status toggled', data: coupon });
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  await logUserActivity({
    user: req.user,
    type: 'admin_coupon_updated',
    targetType: 'coupon',
    targetId: coupon._id,
    targetName: `Deleted coupon: ${coupon.code}`,
  });
  sendSuccess(res, { message: 'Coupon deleted' });
});
