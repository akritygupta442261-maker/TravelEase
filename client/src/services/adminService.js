import api from './api';
import { DEMO_COUPONS, DESTINATIONS, PACKAGES } from '../data/catalogData';
import { readLocalActivities } from './activityService';

const DEMO_ADMIN_KEY = 'travelease_demo_admin_v1';
const DEMO_BOOKINGS_KEY = 'travelease_demo_bookings_v1';
const DEMO_WISHLIST_KEY = 'travelease_wishlist_v1';

function initDemoState() {
  try {
    const raw = localStorage.getItem(DEMO_ADMIN_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Default
  }
  const initial = {
    destinations: DESTINATIONS.map((d, i) => ({ ...d, _id: d.id, isFeatured: i < 6 })),
    packages: PACKAGES.map((p, i) => ({
      ...p,
      _id: p.id,
      destinationName: p.destination,
      isTrending: i < 4,
      isAvailable: true,
    })),
    users: [
      {
        _id: 'demo-user-1',
        name: 'Elena Vance',
        email: 'elena@travelease.demo',
        role: 'user',
        phone: '+91 98201 44510',
        isActive: true,
        createdAt: '2026-09-12T10:00:00Z',
        lastLoginAt: null,
      },
      {
        _id: 'demo-admin-1',
        name: 'Arjun Malhotra',
        email: 'admin@travelease.demo',
        role: 'admin',
        phone: '+91 98111 77230',
        isActive: true,
        createdAt: '2026-08-01T09:00:00Z',
        lastLoginAt: new Date().toISOString(),
      },
    ],
    reviews: DESTINATIONS.slice(0, 4).flatMap((d) =>
      (d.reviews || []).map((r) => ({
        _id: r.id,
        authorName: r.author,
        rating: r.rating,
        comment: r.comment,
        destination: { name: d.name, country: d.country },
        createdAt: new Date().toISOString(),
      }))
    ),
    coupons: Object.entries(DEMO_COUPONS).map(([code, c]) => ({
      _id: `coupon_${code}`,
      code,
      description: c.label,
      discountType: c.type,
      discountValue: c.value,
      minOrderAmount: 50000,
      usageLimit: 500,
      usedCount: 0,
      isActive: true,
      expiresAt: '2028-12-31T23:59:59Z',
    })),
  };
  localStorage.setItem(DEMO_ADMIN_KEY, JSON.stringify(initial));
  return initial;
}

function saveDemoState(state) {
  localStorage.setItem(DEMO_ADMIN_KEY, JSON.stringify(state));
}

function readDemoBookings() {
  try {
    const raw = localStorage.getItem(DEMO_BOOKINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function readDemoWishlistIds() {
  try {
    const raw = localStorage.getItem(DEMO_WISHLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function buildDemoDerivedData(state, bookings) {
  const localEvents = readLocalActivities();
  const wishlistIds = readDemoWishlistIds();

  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === 'Paid' && b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (b.pricing?.totalAmount || 0), 0);

  const paymentRecords = bookings.map((b) => {
    const attempts = Array.isArray(b.paymentAttempts) ? b.paymentAttempts : [];
    const latestAttempt = attempts[0] || null;
    const isLive = b.paymentMode === 'Razorpay';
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
      paymentMethod: b.paymentMethod || latestAttempt?.paymentMethod || (isLive ? 'Razorpay' : 'Demo QR'),
      paymentStatus: b.paymentStatus || 'Pending',
      normalizedStatus:
        b.paymentStatus === 'Paid'
          ? 'SUCCESS'
          : b.paymentStatus === 'Failed'
          ? 'FAILED'
          : b.paymentStatus === 'Refunded'
          ? 'REFUNDED'
          : 'PENDING',
      refundStatus:
        b.refundDetails?.status && b.refundDetails.status !== 'None'
          ? b.refundDetails.status
          : b.paymentStatus === 'Refunded'
          ? 'Processed'
          : b.status === 'Cancelled' && b.paymentStatus === 'Paid'
          ? 'Refund Required'
          : 'None',
      adminNotes: b.paymentNotes || '',
      orderRef: b.razorpayOrderId || '—',
      transactionRef: b.razorpayPaymentId || '—',
      bookingStatus: b.status,
      cancelledAt: b.cancelledAt || null,
      paymentDate: b.confirmedAt || b.updatedAt || b.createdAt,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt || b.createdAt,
      attempts,
    };
  });

  const paymentSummary = {
    totalRecords: paymentRecords.length,
    paidCount: paymentRecords.filter((r) => r.paymentStatus === 'Paid' && r.bookingStatus !== 'Cancelled').length,
    pendingCount: paymentRecords.filter((r) => r.paymentStatus === 'Pending' && r.bookingStatus !== 'Cancelled').length,
    failedCount: paymentRecords.filter((r) => r.paymentStatus === 'Failed').length,
    refundedCount: paymentRecords.filter((r) => r.paymentStatus === 'Refunded').length,
    refundDueCount: paymentRecords.filter((r) => r.refundStatus === 'Refund Required').length,
    collectedRevenue: paymentRecords
      .filter((r) => r.paymentStatus === 'Paid' && r.paymentMode === 'LIVE' && r.bookingStatus !== 'Cancelled')
      .reduce((s, r) => s + r.amount, 0),
    demoVolume: paymentRecords
      .filter((r) => r.paymentStatus === 'Paid' && r.paymentMode === 'DEMO' && r.bookingStatus !== 'Cancelled')
      .reduce((s, r) => s + r.amount, 0),
    refundedAmount: paymentRecords
      .filter((r) => r.paymentStatus === 'Refunded' && r.paymentMode === 'LIVE')
      .reduce((s, r) => s + r.amount, 0),
    refundDueAmount: paymentRecords
      .filter((r) => r.refundStatus === 'Refund Required')
      .reduce((s, r) => s + r.amount, 0),
  };

  const recentLogins = localEvents.filter((e) => e.type === 'login' || e.type === 'register');
  const searchedDestinations = localEvents.filter((e) => e.type === 'search');
  const viewedDestinations = localEvents.filter((e) => e.type === 'destination_view');
  const packageSelections = localEvents.filter((e) => e.type === 'package_view');
  const wishlistActivities = localEvents.filter((e) => e.type === 'wishlist_add' || e.type === 'wishlist_remove');
  const bookingStartedEvents = localEvents.filter((e) => e.type === 'booking_started');
  const incompleteBookings = bookings.filter(
    (b) => (b.paymentStatus === 'Pending' || b.paymentStatus === 'Failed') && b.status !== 'Cancelled'
  );

  const activities = {
    summary: {
      loginCount: recentLogins.length,
      searchCount: searchedDestinations.length,
      destinationViewCount: viewedDestinations.length,
      packageViewCount: packageSelections.length,
      wishlistEventCount: wishlistActivities.length,
      incompleteBookingsCount: incompleteBookings.length,
    },
    recentLogins,
    recentLoginsUsers: state.users.filter((u) => u.lastLoginAt),
    searchedDestinations,
    viewedDestinations,
    packageSelections,
    wishlistActivities,
    wishlists: wishlistIds.length
      ? [
          {
            _id: 'demo-wishlist',
            user: { name: 'Current Browser Session', email: 'session@travelease.demo' },
            destinations: state.destinations.filter((d) => wishlistIds.includes(d.id || d._id)),
            packages: state.packages.filter((p) => wishlistIds.includes(p.id || p._id)),
            updatedAt: new Date().toISOString(),
          },
        ]
      : [],
    incompleteBookings,
    bookingStartedEvents,
  };

  const destViewsBySlug = new Map();
  viewedDestinations.forEach((e) => {
    destViewsBySlug.set(e.targetSlug, (destViewsBySlug.get(e.targetSlug) || 0) + 1);
  });
  const pkgViewsBySlug = new Map();
  packageSelections.forEach((e) => {
    pkgViewsBySlug.set(e.targetSlug, (pkgViewsBySlug.get(e.targetSlug) || 0) + 1);
  });

  const popularDestinations = state.destinations
    .map((d) => {
      const destBookings = bookings.filter((b) => b.destinationName?.toLowerCase().includes(d.name.toLowerCase()));
      return {
        _id: d._id,
        name: d.name,
        country: d.country,
        slug: d.slug,
        rating: d.rating,
        reviewCount: d.reviewCount || 0,
        views: destViewsBySlug.get(d.slug) || 0,
        saves: wishlistIds.includes(d.id || d._id) ? 1 : 0,
        bookings: destBookings.length,
        revenue: destBookings
          .filter((b) => b.paymentStatus === 'Paid' && b.status !== 'Cancelled')
          .reduce((s, b) => s + (b.pricing?.totalAmount || 0), 0),
      };
    })
    .sort((a, b) => b.bookings * 5 + b.views * 2 + b.rating - (a.bookings * 5 + a.views * 2 + a.rating))
    .slice(0, 6);

  const mostViewedPackages = state.packages
    .map((p) => {
      const pkgBookings = bookings.filter((b) => b.package?.slug === p.slug || b.package?._id === p._id);
      return {
        _id: p._id,
        title: p.title,
        slug: p.slug,
        destinationName: p.destinationName || p.destination,
        category: p.category,
        price: p.price,
        rating: p.rating,
        views: pkgViewsBySlug.get(p.slug) || 0,
        saves: wishlistIds.includes(p.id || p._id) ? 1 : 0,
        bookings: pkgBookings.length,
        revenue: pkgBookings
          .filter((b) => b.paymentStatus === 'Paid' && b.status !== 'Cancelled')
          .reduce((s, b) => s + (b.pricing?.totalAmount || 0), 0),
      };
    })
    .sort((a, b) => b.views * 3 + b.bookings * 5 + b.rating - (a.views * 3 + a.bookings * 5 + a.rating))
    .slice(0, 6);

  const trendsMap = new Map();
  bookings.forEach((b) => {
    const month = (b.createdAt || new Date().toISOString()).slice(0, 7);
    const cur = trendsMap.get(month) || { month, bookings: 0, revenue: 0 };
    cur.bookings += 1;
    if (b.paymentStatus === 'Paid' && b.status !== 'Cancelled') cur.revenue += b.pricing?.totalAmount || 0;
    trendsMap.set(month, cur);
  });

  const statusCounts = ['Pending', 'Confirmed', 'Completed', 'Cancelled'].map((status) => ({
    status,
    count: bookings.filter((b) => b.status === status).length,
  }));

  const activityCountsMap = new Map();
  localEvents.forEach((e) => activityCountsMap.set(e.type, (activityCountsMap.get(e.type) || 0) + 1));

  const analytics = {
    popularDestinations,
    mostViewedPackages,
    bookingTrends: Array.from(trendsMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
    bookingStatusBreakdown: statusCounts.filter((s) => s.count > 0),
    paymentModeBreakdown: ['Demo', 'Razorpay']
      .map((mode) => {
        const list = bookings.filter((b) => (b.paymentMode || 'Demo') === mode && b.paymentStatus === 'Paid' && b.status !== 'Cancelled');
        return { mode, count: list.length, revenue: list.reduce((s, b) => s + (b.pricing?.totalAmount || 0), 0) };
      })
      .filter((m) => m.count > 0),
    revenueReport: {
      totalBookings: bookings.length,
      grossPaidRevenue: totalRevenue,
      totalDiscounts: bookings.reduce((s, b) => s + (b.pricing?.discountAmount || 0), 0),
      refundedAmount: paymentSummary.refundedAmount,
      paidBookings: paymentSummary.paidCount,
      averageOrderValue: paymentSummary.paidCount > 0 ? Math.round(totalRevenue / paymentSummary.paidCount) : 0,
    },
    activitySummary: Array.from(activityCountsMap.entries()).map(([type, count]) => ({ type, count })),
  };

  const enrichedUsers = state.users.map((u) => {
    const userBookings = bookings.filter((b) => b.user === u._id || b.leadContact?.email === u.email);
    return {
      ...u,
      isActive: u.isActive !== false,
      bookingsCount: userBookings.length,
      totalSpent: userBookings
        .filter((b) => b.paymentStatus === 'Paid' && b.status !== 'Cancelled')
        .reduce((s, b) => s + (b.pricing?.totalAmount || 0), 0),
    };
  });

  return {
    overview: {
      stats: {
        totalUsers: state.users.length,
        activeUsers: state.users.filter((u) => u.isActive !== false).length,
        totalDestinations: state.destinations.length,
        totalPackages: state.packages.length,
        activePackages: state.packages.filter((p) => p.isAvailable !== false).length,
        totalBookings: bookings.length,
        pendingBookings: bookings.filter((b) => b.status === 'Pending' || b.status === 'PENDING_PAYMENT').length,
        confirmedBookings: bookings.filter((b) => b.status === 'Confirmed').length,
        completedBookings: bookings.filter((b) => b.status === 'Completed').length,
        cancelledBookings: bookings.filter((b) => b.status === 'Cancelled').length,
        successfulPayments: paymentSummary.paidCount,
        pendingPayments: paymentSummary.pendingCount,
        failedPayments: paymentSummary.failedCount,
        refundedPayments: paymentSummary.refundedCount,
        totalReviews: state.reviews.length,
        pendingReviews: state.reviews.filter((r) => !r.isVerified).length,
        pendingSupportTickets: (state.supportTickets || []).filter((t) => t.status !== 'Resolved').length,
        activeCoupons: state.coupons.filter((c) => c.isActive).length,
        totalRevenue,
      },
      monthlyTrends: Array.from(trendsMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
      popularDestinations: [...state.destinations].sort((a, b) => b.rating - a.rating).slice(0, 5),
      popularPackages: [...state.packages].sort((a, b) => b.rating - a.rating).slice(0, 5),
      recentBookings: bookings.slice(0, 6),
      recentTransactions: paymentRecords.slice(0, 6).map((p) => ({
        ...p,
        transactionId: p.transactionRef,
        date: p.updatedAt || p.createdAt,
      })),
      latestReviews: state.reviews.slice(0, 5),
    },
    destinations: state.destinations,
    packages: state.packages,
    bookings,
    users: enrichedUsers,
    payments: { records: paymentRecords, summary: paymentSummary },
    activities: { ...activities, events: localEvents },
    analytics,
    reviews: state.reviews,
    supportTickets: state.supportTickets || [],
    coupons: state.coupons,
  };
}

function buildDemoOverview(state, bookings, range = 'year') {
  const localEvents = readLocalActivities();
  const now = new Date();
  let start = new Date(now.getFullYear(), 0, 1);
  let useDaily = false;
  if (range === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    useDaily = true;
  } else if (range === '30d') {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    useDaily = true;
  } else if (range === '3m') {
    start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  }

  const inRangeBookings = bookings.filter((b) => {
    const dt = b.createdAt ? new Date(b.createdAt) : now;
    return dt >= start && dt <= now;
  });

  const bucketMap = new Map();
  inRangeBookings.forEach((b) => {
    const iso = (b.createdAt || now.toISOString()).slice(0, useDaily ? 10 : 7);
    const cur = bucketMap.get(iso) || {
      month: iso,
      label: iso,
      bookings: 0,
      revenue: 0,
      confirmed: 0,
      pending: 0,
      completed: 0,
      cancelled: 0,
      successfulPayments: 0,
      pendingPayments: 0,
      failedPayments: 0,
    };
    cur.bookings += 1;
    if (b.paymentStatus === 'Paid' && b.status !== 'Cancelled') {
      cur.revenue += b.pricing?.totalAmount || 0;
      cur.successfulPayments += 1;
    } else if (b.paymentStatus === 'Failed') {
      cur.failedPayments += 1;
    } else if (b.status !== 'Cancelled') {
      cur.pendingPayments += 1;
    }
    if (b.status === 'Confirmed') cur.confirmed += 1;
    else if (b.status === 'Completed') cur.completed += 1;
    else if (b.status === 'Cancelled') cur.cancelled += 1;
    else cur.pending += 1;
    bucketMap.set(iso, cur);
  });

  const confirmedCount = inRangeBookings.filter((b) => b.status === 'Confirmed').length;
  const pendingCount = inRangeBookings.filter(
    (b) => b.status === 'Pending' || b.status === 'PENDING_PAYMENT'
  ).length;
  const completedCount = inRangeBookings.filter((b) => b.status === 'Completed').length;
  const cancelledCount = inRangeBookings.filter((b) => b.status === 'Cancelled').length;
  const totalInRange = inRangeBookings.length;

  const statusDistribution = [
    { status: 'Confirmed', count: confirmedCount },
    { status: 'Pending', count: pendingCount },
    { status: 'Completed', count: completedCount },
    { status: 'Cancelled', count: cancelledCount },
  ].map((s) => ({
    ...s,
    percentage: totalInRange ? Number(((s.count / totalInRange) * 100).toFixed(1)) : 0,
  }));

  const destRankMap = new Map();
  inRangeBookings.forEach((b) => {
    const key = b.destinationName || b.package?.destinationName || 'Curated Destination';
    const cur = destRankMap.get(key) || { name: key, bookings: 0, revenue: 0 };
    cur.bookings += 1;
    if (b.paymentStatus === 'Paid' && b.status !== 'Cancelled') cur.revenue += b.pricing?.totalAmount || 0;
    destRankMap.set(key, cur);
  });

  const popularDestinationsRanked = Array.from(destRankMap.values())
    .sort((a, b) => b.bookings - a.bookings || b.revenue - a.revenue)
    .slice(0, 6);

  const totalRevenue = inRangeBookings
    .filter((b) => b.paymentStatus === 'Paid' && b.paymentMode === 'Razorpay' && b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (b.pricing?.totalAmount || 0), 0);

  const demoRevenueVolume = inRangeBookings
    .filter((b) => b.paymentStatus === 'Paid' && b.paymentMode !== 'Razorpay' && b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (b.pricing?.totalAmount || 0), 0);

  return {
    range,
    stats: {
      totalUsers: state.users.length,
      usersInRange: state.users.length,
      activeUsers: state.users.filter((u) => u.isActive !== false).length,
      blockedUsers: state.users.filter((u) => u.isActive === false).length,
      totalDestinations: state.destinations.length,
      totalPackages: state.packages.length,
      activePackages: state.packages.filter((p) => p.isAvailable !== false).length,
      totalBookings: totalInRange,
      pendingBookings: pendingCount,
      confirmedBookings: confirmedCount,
      completedBookings: completedCount,
      cancelledBookings: cancelledCount,
      successfulPayments: inRangeBookings.filter(
        (b) => b.paymentStatus === 'Paid' && b.status !== 'Cancelled'
      ).length,
      pendingPayments: inRangeBookings.filter(
        (b) => b.paymentStatus === 'Pending' && b.status !== 'Cancelled'
      ).length,
      failedPayments: inRangeBookings.filter((b) => b.paymentStatus === 'Failed').length,
      refundedPayments: inRangeBookings.filter((b) => b.paymentStatus === 'Refunded').length,
      totalReviews: state.reviews.length,
      pendingReviews: state.reviews.filter((r) => !r.isVerified).length,
      pendingSupportTickets: (state.supportTickets || []).filter((t) => t.status !== 'Resolved').length,
      activeCoupons: state.coupons.filter((c) => c.isActive).length,
      totalRevenue,
      demoRevenueVolume,
      comparisons: {},
    },
    monthlyTrends: Array.from(bucketMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
    statusDistribution,
    popularDestinationsRanked,
    popularDestinations: [...state.destinations].sort((a, b) => b.rating - a.rating).slice(0, 5),
    popularPackages: [...state.packages].sort((a, b) => b.rating - a.rating).slice(0, 5),
    recentBookings: bookings.slice(0, 6),
    recentTransactions: bookings.slice(0, 6).map((b) => ({
      _id: b._id,
      bookingCode: b.bookingCode,
      transactionId: b.razorpayPaymentId || '—',
      customerName: b.leadContact?.name || b.user?.name || 'Guest',
      packageTitle: b.package?.title || b.destinationName,
      amount: b.pricing?.totalAmount || 0,
      paymentMode: b.paymentMode || 'Demo',
      paymentStatus: b.paymentStatus || 'Pending',
      refundStatus: b.refundDetails?.status || 'None',
      date: b.confirmedAt || b.updatedAt || b.createdAt,
    })),
    latestReviews: state.reviews.slice(0, 5),
    recentAdminActivities: localEvents
      .filter((e) => e.actorRole === 'admin' || String(e.type || '').startsWith('admin_'))
      .slice(0, 6),
  };
}

export async function fetchAdminOverview({ range = 'year', isDemo }) {
  if (!isDemo) {
    const { data } = await api.get(`/admin/overview?range=${encodeURIComponent(range)}`);
    return data.data;
  }
  const state = initDemoState();
  const bookings = readDemoBookings();
  return buildDemoOverview(state, bookings, range);
}

export async function loadAdminDashboard({ isDemo, range = 'year' }) {
  if (!isDemo) {
    const [overview, dests, pkgs, bookings, payments, users, activities, analytics, reviews, support, coupons] =
      await Promise.all([
        api.get(`/admin/overview?range=${encodeURIComponent(range)}`),
        api.get('/destinations?limit=100'),
        api.get('/admin/packages'),
        api.get('/admin/bookings'),
        api.get('/admin/payments'),
        api.get('/admin/users'),
        api.get('/admin/activities'),
        api.get('/admin/analytics'),
        api.get('/admin/reviews'),
        api.get('/admin/support'),
        api.get('/admin/coupons'),
      ]);
    return {
      overview: overview.data.data,
      destinations: dests.data.data,
      packages: pkgs.data.data,
      bookings: bookings.data.data,
      payments: payments.data.data,
      users: users.data.data,
      activities: activities.data.data,
      analytics: analytics.data.data,
      reviews: reviews.data.data,
      supportTickets: support.data.data,
      coupons: coupons.data.data,
    };
  }

  const state = initDemoState();
  const bookings = readDemoBookings();
  const derived = buildDemoDerivedData(state, bookings);
  derived.overview = buildDemoOverview(state, bookings, range);
  return derived;
}

export async function saveDestinationAdmin(payload, editId, { isDemo }) {
  if (!isDemo) {
    const { data } = editId
      ? await api.patch(`/admin/destinations/${editId}`, payload)
      : await api.post('/admin/destinations', payload);
    return data.data;
  }
  const state = initDemoState();
  if (editId) {
    state.destinations = state.destinations.map((d) => (d._id === editId ? { ...d, ...payload } : d));
    saveDemoState(state);
    return state.destinations.find((d) => d._id === editId);
  }
  const created = {
    ...payload,
    _id: `dest_${Date.now()}`,
    id: `dest_${Date.now()}`,
    slug: `${payload.name}-${payload.country}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    rating: 4.9,
    reviewCount: 0,
  };
  state.destinations.unshift(created);
  saveDemoState(state);
  return created;
}

export async function deleteDestinationAdmin(id, { isDemo }) {
  if (!isDemo) {
    await api.delete(`/admin/destinations/${id}`);
    return;
  }
  const state = initDemoState();
  state.destinations = state.destinations.filter((d) => d._id !== id);
  saveDemoState(state);
}

export async function savePackageAdmin(payload, editId, { isDemo }) {
  if (!isDemo) {
    const { data } = editId
      ? await api.patch(`/admin/packages/${editId}`, payload)
      : await api.post('/admin/packages', payload);
    return data.data;
  }
  const state = initDemoState();
  const dest = state.destinations.find((d) => d._id === payload.destination || d.id === payload.destination);
  if (editId) {
    state.packages = state.packages.map((p) =>
      p._id === editId || p.id === editId
        ? {
            ...p,
            ...payload,
            ...(dest
              ? { destinationName: `${dest.name}, ${dest.country}`, destinationSlug: dest.slug }
              : {}),
          }
        : p
    );
    saveDemoState(state);
    return state.packages.find((p) => p._id === editId || p.id === editId);
  }
  const created = {
    ...payload,
    _id: `pkg_${Date.now()}`,
    id: `pkg_${Date.now()}`,
    slug: payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
    destinationName: dest ? `${dest.name}, ${dest.country}` : 'Curated Destination',
    destinationSlug: dest?.slug || '',
    itinerary: payload.itinerary || [
      { day: 'Day 1', title: 'VIP Arrival & Sanctuary Check-In', detail: payload.hotelDetails },
    ],
    rating: 4.9,
    reviewsCount: 0,
  };
  state.packages.unshift(created);
  saveDemoState(state);
  return created;
}

export async function deletePackageAdmin(id, { isDemo }) {
  if (!isDemo) {
    await api.delete(`/admin/packages/${id}`);
    return;
  }
  const state = initDemoState();
  state.packages = state.packages.filter((p) => p._id !== id);
  saveDemoState(state);
}

export async function updateBookingStatusAdmin(id, status, reason = '', { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/admin/bookings/${id}/status`, { status, reason });
    return data.data;
  }
  const bookings = readDemoBookings().map((b) => {
    if (b._id !== id) return b;
    if (status === 'Completed' && b.paymentStatus !== 'Paid') {
      throw new Error('Booking cannot be marked Completed before payment is Paid');
    }
    const nextHistory = [
      ...(b.statusHistory || []),
      {
        status,
        note: reason || `Status updated to ${status}`,
        updatedByName: 'Admin',
        updatedByRole: 'admin',
        timestamp: new Date().toISOString(),
      },
    ];
    return {
      ...b,
      status,
      cancelledAt: status === 'Cancelled' ? b.cancelledAt || new Date().toISOString() : b.cancelledAt,
      cancellationReason: status === 'Cancelled' ? reason || 'Cancelled by administrator' : b.cancellationReason,
      refundDetails:
        status === 'Cancelled' && b.paymentStatus === 'Paid'
          ? {
              status: 'Refund Required',
              note: 'Demo payment cannot trigger live Razorpay refund; marked for manual review.',
              requestedAt: new Date().toISOString(),
            }
          : b.refundDetails,
      statusHistory: nextHistory,
    };
  });
  localStorage.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(bookings));
  return bookings.find((b) => b._id === id);
}

export async function moderateReviewAdmin(id, payload, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/admin/reviews/${id}/moderate`, payload);
    return data.data;
  }
  const state = initDemoState();
  state.reviews = state.reviews.map((r) =>
    r._id === id
      ? {
          ...r,
          verificationStatus: payload.status,
          isVerified: payload.status === 'Verified',
          moderationNote: payload.note || '',
          moderatedAt: new Date().toISOString(),
        }
      : r
  );
  saveDemoState(state);
  return state.reviews.find((r) => r._id === id);
}

export async function updateSupportStatusAdmin(id, status, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/admin/support/${id}/status`, { status });
    return data.data;
  }
  const state = initDemoState();
  state.supportTickets = (state.supportTickets || []).map((t) =>
    t._id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
  );
  saveDemoState(state);
  return state.supportTickets.find((t) => t._id === id);
}

export async function replySupportTicketAdmin(id, payload, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.post(`/admin/support/${id}/reply`, payload);
    return data.data;
  }
  const state = initDemoState();
  state.supportTickets = (state.supportTickets || []).map((t) =>
    t._id === id
      ? {
          ...t,
          status: payload.status || (t.status === 'Open' ? 'In Progress' : t.status),
          lastRepliedAt: new Date().toISOString(),
          replies: [
            ...(t.replies || []),
            {
              _id: `rep_${Date.now()}`,
              senderRole: 'admin',
              senderName: 'Admin Concierge',
              message: payload.message,
              createdAt: new Date().toISOString(),
            },
          ],
        }
      : t
  );
  saveDemoState(state);
  return state.supportTickets.find((t) => t._id === id);
}

export async function updateUserAdmin(id, payload, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/admin/users/${id}`, payload);
    return data.data;
  }
  const state = initDemoState();
  const target = state.users.find((u) => u._id === id);
  if (!target) throw new Error('User not found');
  if (target.role === 'admin' && payload.isActive === false) {
    const otherAdmins = state.users.filter(
      (u) => u._id !== id && u.role === 'admin' && u.isActive !== false
    );
    if (otherAdmins.length === 0) {
      throw new Error('Cannot block the last active administrator');
    }
  }
  state.users = state.users.map((u) =>
    u._id === id
      ? {
          ...u,
          ...payload,
          blockedAt: payload.isActive === false ? new Date().toISOString() : null,
          blockedReason: payload.isActive === false ? payload.reason || '' : '',
        }
      : u
  );
  saveDemoState(state);
  return state.users.find((u) => u._id === id);
}

export async function savePaymentNoteAdmin(bookingId, note, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/admin/payments/${bookingId}/note`, { note });
    return data.data;
  }
  const bookings = readDemoBookings().map((b) =>
    b._id === bookingId ? { ...b, paymentNotes: note } : b
  );
  localStorage.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(bookings));
  return { bookingId, adminNotes: note };
}

export async function deleteReviewAdmin(id, { isDemo }) {
  if (!isDemo) {
    await api.delete(`/admin/reviews/${id}`);
    return;
  }
  const state = initDemoState();
  state.reviews = state.reviews.filter((r) => r._id !== id);
  saveDemoState(state);
}

export async function createCouponAdmin(payload, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.post('/admin/coupons', payload);
    return data.data;
  }
  const state = initDemoState();
  const created = {
    ...payload,
    _id: `coupon_${Date.now()}`,
    code: payload.code.toUpperCase(),
    usedCount: 0,
    isActive: true,
  };
  state.coupons.unshift(created);
  saveDemoState(state);
  return created;
}

export async function toggleCouponAdmin(id, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/admin/coupons/${id}`);
    return data.data;
  }
  const state = initDemoState();
  state.coupons = state.coupons.map((c) => (c._id === id ? { ...c, isActive: !c.isActive } : c));
  saveDemoState(state);
  return state.coupons.find((c) => c._id === id);
}

export async function deleteCouponAdmin(id, { isDemo }) {
  if (!isDemo) {
    await api.delete(`/admin/coupons/${id}`);
    return;
  }
  const state = initDemoState();
  state.coupons = state.coupons.filter((c) => c._id !== id);
  saveDemoState(state);
}
