import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import Coupon from '../models/Coupon.js';
import Wishlist from '../models/Wishlist.js';
import UserActivity from '../models/UserActivity.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function toSlug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const VALID_BOOKING_TRANSITIONS = {
  Pending: ['Pending', 'Confirmed', 'Cancelled'],
  Confirmed: ['Confirmed', 'Completed', 'Cancelled'],
  Completed: ['Completed'],
  Cancelled: ['Cancelled'],
};

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalDestinations,
    totalPackages,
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
    activeCoupons,
    revenueAgg,
    popularDestinations,
    popularPackages,
    recentBookings,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    Destination.countDocuments(),
    Package.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'Pending' }),
    Booking.countDocuments({ status: 'Confirmed' }),
    Booking.countDocuments({ status: 'Completed' }),
    Booking.countDocuments({ status: 'Cancelled' }),
    Booking.countDocuments({ paymentStatus: 'Paid' }),
    Booking.countDocuments({ paymentStatus: 'Pending' }),
    Booking.countDocuments({ paymentStatus: 'Failed' }),
    Booking.countDocuments({ paymentStatus: 'Refunded' }),
    Review.countDocuments(),
    Coupon.countDocuments({ isActive: true }),
    Booking.aggregate([
      { $match: { paymentStatus: 'Paid', status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$pricing.totalAmount' } } },
    ]),
    Destination.find().sort({ reviewCount: -1, rating: -1 }).limit(5).select('name country slug startingPrice rating reviewCount isFeatured image').lean(),
    Package.find().sort({ reviewsCount: -1, rating: -1 }).limit(5).select('title destinationName slug price rating reviewsCount isTrending isAvailable image').lean(),
    Booking.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email').populate('package', 'title').lean(),
  ]);

  sendSuccess(res, {
    message: 'Admin dashboard statistics retrieved',
    data: {
      stats: {
        totalUsers,
        activeUsers,
        totalDestinations,
        totalPackages,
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
        activeCoupons,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      },
      popularDestinations,
      popularPackages,
      recentBookings,
    },
  });
});

export const adminCreateDestination = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.slug = payload.slug ? toSlug(payload.slug) : toSlug(`${payload.name}-${payload.country}`);
  payload.overview = payload.overview?.length ? payload.overview : [payload.shortDescription];
  if (!payload.gallery?.length && payload.image) payload.gallery = [payload.image];
  const destination = await Destination.create(payload);
  sendSuccess(res, { statusCode: 201, message: 'Destination created', data: destination });
});

export const adminUpdateDestination = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (payload.shortDescription && !payload.overview) {
    payload.overview = [payload.shortDescription];
  }
  const destination = await Destination.findByIdAndUpdate(req.params.id, { $set: payload }, { new: true, runValidators: true });
  if (!destination) throw new ApiError(404, 'Destination not found');
  sendSuccess(res, { message: 'Destination updated', data: destination });
});

export const adminDeleteDestination = asyncHandler(async (req, res) => {
  const destination = await Destination.findByIdAndDelete(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found');
  sendSuccess(res, { message: 'Destination deleted' });
});

export const adminCreatePackage = asyncHandler(async (req, res) => {
  const dest = await Destination.findById(req.body.destination);
  if (!dest) throw new ApiError(404, 'Referenced destination not found');
  const payload = {
    ...req.body,
    slug: req.body.slug ? toSlug(req.body.slug) : toSlug(req.body.title),
    destinationName: `${dest.name}, ${dest.country}`,
    destinationSlug: dest.slug,
  };
  const pkg = await Package.create(payload);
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
  sendSuccess(res, { message: 'Package updated', data: pkg });
});

export const adminDeletePackage = asyncHandler(async (req, res) => {
  const pkg = await Package.findByIdAndDelete(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  sendSuccess(res, { message: 'Package deleted' });
});

export const adminGetBookings = asyncHandler(async (_req, res) => {
  const bookings = await Booking.find()
    .sort({ createdAt: -1 })
    .populate('user', 'name email phone')
    .populate('package', 'title slug destinationName duration image')
    .lean();
  sendSuccess(res, { message: 'All bookings retrieved', data: bookings });
});

export const adminUpdateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const nextStatus = req.body.status;
  const allowedNext = VALID_BOOKING_TRANSITIONS[booking.status] || ['Pending', 'Confirmed', 'Cancelled', 'Completed'];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(400, `Cannot transition booking from ${booking.status} to ${nextStatus}`);
  }
  if (nextStatus === 'Completed' && booking.paymentStatus !== 'Paid') {
    throw new ApiError(400, 'Booking cannot be marked Completed before payment is Paid');
  }

  booking.status = nextStatus;
  if (nextStatus === 'Cancelled') {
    booking.cancelledAt = booking.cancelledAt || new Date();
    booking.cancellationReason = booking.cancellationReason || 'Cancelled by administrator';
    if (booking.paymentStatus === 'Paid') booking.paymentStatus = 'Refunded';
  }
  await booking.save();
  await booking.populate('user', 'name email phone');
  await booking.populate('package', 'title slug destinationName duration image');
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
      lastLoginAt: u.lastLoginAt || null,
      createdAt: u.createdAt,
      bookingsCount: stats.bookingsCount,
      totalSpent: stats.totalSpent,
    };
  });

  sendSuccess(res, { message: 'Users retrieved', data: enriched });
});

export const adminUpdateUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }
  const user = await User.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!user) throw new ApiError(404, 'User not found');
  sendSuccess(res, { message: 'User updated', data: user });
});

export const adminGetPayments = asyncHandler(async (req, res) => {
  const { status = 'all' } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.paymentStatus = status;

  const bookings = await Booking.find(filter)
    .sort({ createdAt: -1 })
    .populate('user', 'name email')
    .populate('package', 'title destinationName')
    .select('bookingCode user package destinationName pricing paymentMode paymentStatus razorpayOrderId razorpayPaymentId status cancelledAt createdAt updatedAt')
    .lean();

  const records = bookings.map((b) => ({
    _id: b._id,
    bookingCode: b.bookingCode,
    customerName: b.user?.name || 'Guest',
    customerEmail: b.user?.email || '',
    packageTitle: b.package?.title || b.destinationName,
    destinationName: b.destinationName,
    amount: b.pricing?.totalAmount || 0,
    discountAmount: b.pricing?.discountAmount || 0,
    currency: b.pricing?.currency || 'INR',
    paymentMode: b.paymentMode || 'Demo',
    paymentStatus: b.paymentStatus || 'Pending',
    refundStatus:
      b.paymentStatus === 'Refunded'
        ? 'Refunded'
        : b.status === 'Cancelled' && b.paymentStatus === 'Paid'
        ? 'Refund Due'
        : 'None',
    orderRef: b.razorpayOrderId || '—',
    transactionRef: b.razorpayPaymentId || '—',
    bookingStatus: b.status,
    cancelledAt: b.cancelledAt || null,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  }));

  const summary = {
    totalRecords: records.length,
    paidCount: records.filter((r) => r.paymentStatus === 'Paid').length,
    pendingCount: records.filter((r) => r.paymentStatus === 'Pending').length,
    failedCount: records.filter((r) => r.paymentStatus === 'Failed').length,
    refundedCount: records.filter((r) => r.paymentStatus === 'Refunded').length,
    collectedRevenue: records
      .filter((r) => r.paymentStatus === 'Paid' && r.bookingStatus !== 'Cancelled')
      .reduce((acc, r) => acc + r.amount, 0),
    refundedAmount: records
      .filter((r) => r.paymentStatus === 'Refunded')
      .reduce((acc, r) => acc + r.amount, 0),
  };

  sendSuccess(res, { message: 'Payment records retrieved', data: { records, summary } });
});

export const adminGetActivities = asyncHandler(async (_req, res) => {
  const [recentEvents, recentLoginsUsers, wishlists, incompleteBookings] = await Promise.all([
    UserActivity.find().sort({ createdAt: -1 }).limit(120).populate('user', 'name email role').lean(),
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

  const recentLogins = recentEvents.filter((e) => e.type === 'login' || e.type === 'register');
  const searchedDestinations = recentEvents.filter((e) => e.type === 'search');
  const viewedDestinations = recentEvents.filter((e) => e.type === 'destination_view');
  const packageSelections = recentEvents.filter((e) => e.type === 'package_view');
  const wishlistActivities = recentEvents.filter(
    (e) => e.type === 'wishlist_add' || e.type === 'wishlist_remove'
  );
  const bookingStartedEvents = recentEvents.filter((e) => e.type === 'booking_started');

  sendSuccess(res, {
    message: 'User activity retrieved',
    data: {
      summary: {
        loginCount: recentLogins.length || recentLoginsUsers.length,
        searchCount: searchedDestinations.length,
        destinationViewCount: viewedDestinations.length,
        packageViewCount: packageSelections.length,
        wishlistEventCount: wishlistActivities.length,
        incompleteBookingsCount: incompleteBookings.length,
      },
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
                { $and: [{ $eq: ['$paymentStatus', 'Paid'] }, { $ne: ['$status', 'Cancelled'] }] },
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
                { $and: [{ $eq: ['$paymentStatus', 'Paid'] }, { $ne: ['$status', 'Cancelled'] }] },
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
                { $and: [{ $eq: ['$paymentStatus', 'Paid'] }, { $ne: ['$status', 'Cancelled'] }] },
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

export const adminGetReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find().sort({ createdAt: -1 }).populate('destination', 'name country').populate('package', 'title').lean();
  sendSuccess(res, { message: 'Reviews retrieved', data: reviews });
});

export const adminDeleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  sendSuccess(res, { message: 'Review removed' });
});

export const adminGetCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  sendSuccess(res, { message: 'Coupons retrieved', data: coupons });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({ ...req.body, code: req.body.code.toUpperCase(), expiresAt: new Date(req.body.expiresAt) });
  sendSuccess(res, { statusCode: 201, message: 'Coupon created', data: coupon });
});

export const adminToggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  sendSuccess(res, { message: 'Coupon status toggled', data: coupon });
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  sendSuccess(res, { message: 'Coupon deleted' });
});
