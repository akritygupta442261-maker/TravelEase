import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import app from '../app.js';
import { authorize } from '../middleware/authMiddleware.js';
import { canCancelBooking, generateBookingCode, generateTicketId } from '../services/bookingService.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedIfEmpty } from '../utils/seedHelper.js';
import { createPaymentOrder, issueRazorpayRefund } from '../services/paymentService.js';
import { destinationQuerySchema } from '../validators/destinationValidator.js';
import { packageQuerySchema } from '../validators/packageValidator.js';
import { createBookingSchema } from '../validators/bookingValidator.js';
import {
  adminBookingStatusSchema,
  adminPackageSchema,
  adminPaymentNoteSchema,
  adminReviewModerationSchema,
  adminUpdateUserSchema,
} from '../validators/adminValidator.js';
import { verifyPaymentSchema } from '../validators/paymentValidator.js';
import { createSupportTicketSchema } from '../validators/supportValidator.js';
import { env } from '../config/env.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import Review from '../models/Review.js';
import SupportTicket from '../models/SupportTicket.js';
import User from '../models/User.js';
import UserActivity from '../models/UserActivity.js';

function invokeApp(method, url, body = {}, extraHeaders = {}) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = { 'content-type': 'application/json', ...extraHeaders };
    req.body = body;
    req.ip = '127.0.0.1';
    req.socket = { remoteAddress: '127.0.0.1' };

    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) {
        this.headers[k.toLowerCase()] = v;
      },
      getHeader(k) {
        return this.headers[k.toLowerCase()];
      },
      removeHeader(k) {
        delete this.headers[k.toLowerCase()];
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, body: payload });
      },
      end(data) {
        resolve({ status: this.statusCode, body: data });
      },
    };

    app.handle(req, res, () => resolve({ status: 404, body: null }));
  });
}

test('generateBookingCode formats TE-YYYYMMDD-XXXXXX', () => {
  const code1 = generateBookingCode();
  const code2 = generateBookingCode();
  assert.match(code1, /^TE-\d{8}-[A-F0-9]{6}$/);
  assert.notEqual(code1, code2);
});

test('canCancelBooking enforces cancellation policy rules', () => {
  assert.equal(
    canCancelBooking({ status: 'Confirmed', departureDate: '2028-05-01' }).allowed,
    true
  );
  assert.equal(
    canCancelBooking({ status: 'Cancelled', departureDate: '2028-05-01' }).allowed,
    false
  );
  assert.equal(
    canCancelBooking({ status: 'Completed', departureDate: '2028-05-01' }).allowed,
    false
  );
  const soon = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
  assert.equal(canCancelBooking({ status: 'Confirmed', departureDate: soon }).allowed, false);
});

test('createPaymentOrder defaults to Demo mode in INR when Razorpay keys are absent', async () => {
  const order = await createPaymentOrder({
    amountInr: 145000,
    bookingCode: 'TE-20261203-AAAAAA',
    bookingId: 'bk_test',
  });
  assert.equal(order.mode, 'Demo');
  assert.equal(order.amount, 14500000);
  assert.equal(order.currency, 'INR');
});

test('RBAC authorize middleware blocks non-admin users and permits admins', async () => {
  const userResult = await new Promise((resolve) => {
    authorize('admin')({ user: { role: 'user' } }, {}, (err) => resolve(err));
  });
  assert.equal(userResult.statusCode, 403);

  const adminResult = await new Promise((resolve) => {
    authorize('admin')({ user: { role: 'admin' } }, {}, (err) => resolve(err || null));
  });
  assert.equal(adminResult, null);
});

test('API health, validation, admin registration schema, and auth guards respond as expected', async () => {
  const health = await invokeApp('GET', '/api/v1/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.data.currency, 'INR');

  const badAdminReg = await invokeApp('POST', '/api/v1/auth/admin/register', {
    name: 'Admin',
    email: 'admin@test.com',
    password: 'password123',
  });
  assert.equal(badAdminReg.status, 400);

  const badReg = await invokeApp('POST', '/api/v1/auth/register', { email: 'not-an-email' });
  assert.equal(badReg.status, 400);

  const badNewsletter = await invokeApp('POST', '/api/v1/newsletter/subscribe', { email: 'bad' });
  assert.equal(badNewsletter.status, 400);

  const badActivity = await invokeApp('POST', '/api/v1/activity/track', { type: 'invalid_event' });
  assert.equal(badActivity.status, 400);

  const validDestQuery = destinationQuerySchema.safeParse({ limit: '100' });
  assert.equal(validDestQuery.success, true);
  assert.equal(validDestQuery.data.limit, 100);

  const invalidDestQuery = destinationQuerySchema.safeParse({ limit: '101' });
  assert.equal(invalidDestQuery.success, false);

  const protectedPaths = [
    ['GET', '/api/v1/auth/me'],
    ['GET', '/api/v1/wishlist'],
    ['POST', '/api/v1/bookings'],
    ['GET', '/api/v1/payments/my'],
    ['POST', '/api/v1/payments/create-order'],
    ['GET', '/api/v1/payments/booking/12345/status'],
    ['POST', '/api/v1/reviews'],
    ['GET', '/api/v1/admin/overview'],
    ['GET', '/api/v1/admin/users'],
    ['GET', '/api/v1/admin/packages'],
    ['GET', '/api/v1/admin/bookings'],
    ['GET', '/api/v1/admin/payments'],
    ['PATCH', '/api/v1/admin/payments/12345/note'],
    ['GET', '/api/v1/admin/activities'],
    ['GET', '/api/v1/admin/analytics'],
    ['GET', '/api/v1/admin/reviews'],
    ['PATCH', '/api/v1/admin/reviews/12345/moderate'],
    ['GET', '/api/v1/admin/support'],
    ['PATCH', '/api/v1/admin/support/12345/status'],
    ['POST', '/api/v1/admin/support/12345/reply'],
    ['GET', '/api/v1/support/my'],
    ['GET', '/api/v1/activity/my'],
    ['DELETE', '/api/v1/activity/12345'],
  ];

  for (const [method, path] of protectedPaths) {
    const res = await invokeApp(method, path, {});
    assert.equal(res.status, 401, `${method} ${path} should require authentication`);
  }
});

test('Demo admin invite key, package/booking validators, and PENDING_PAYMENT schema rules match spec', async () => {
  assert.equal(env.adminRegistrationKey, 'TRAVELEASE-DEMO-2026');

  const wrongCodeReg = await invokeApp('POST', '/api/v1/auth/admin/register', {
    name: 'Test Admin',
    email: 'wrongcode@test.com',
    password: 'password123',
    adminAccessCode: 'WRONG-CODE-2026',
  });
  assert.equal(wrongCodeReg.status, 403);

  const pkgQuery = packageQuerySchema.safeParse({ limit: '100' });
  assert.equal(pkgQuery.success, true);
  assert.equal(pkgQuery.data.limit, 100);

  const validAdminPkg = adminPackageSchema.safeParse({
    title: 'Kyoto Zen Immersion',
    destination: '65f000000000000000000001',
    durationDays: 5,
    duration: '5 Days / 4 Nights',
    price: 145000,
    category: 'Cultural Journey',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e',
    description: 'Curated Kyoto retreat with private temple access.',
    hotelDetails: 'Luxury Ryokan Suite',
    transportation: 'Private Chauffeur',
    meals: 'Daily Breakfast & Kaiseki Dinner',
    cancellationPolicy: 'Free cancellation up to 7 days prior.',
    includedServices: ['Airport Transfer', 'Tea Ceremony'],
    excludedServices: ['International Airfare'],
  });
  assert.equal(validAdminPkg.success, true);

  const validSavedBooking = createBookingSchema.safeParse({
    packageId: 'caldera-cliffside-odyssey',
    departureDate: '2027-04-10',
    travelersCount: 2,
    travelersInfo: [{ fullName: 'Aarav Mehta', age: 32 }],
    leadContact: {
      name: 'Aarav Mehta',
      email: 'aarav@example.com',
      phone: '+91 98201 44510',
    },
    saveForLater: true,
  });
  assert.equal(validSavedBooking.success, true);
  assert.equal(validSavedBooking.data.saveForLater, true);

  assert.ok(Booking.schema.path('status').enumValues.includes('PENDING_PAYMENT'));
  assert.ok(Review.schema.path('verificationStatus').enumValues.includes('Verified'));
  assert.ok(Review.schema.path('verificationStatus').enumValues.includes('Rejected'));
  assert.ok(SupportTicket.schema.path('status').enumValues.includes('In Progress'));
  assert.ok(UserActivity.schema.path('actorRole').enumValues.includes('admin'));

  const validModeration = adminReviewModerationSchema.safeParse({ status: 'Verified', note: 'Confirmed' });
  assert.equal(validModeration.success, true);

  const validBookingStatus = adminBookingStatusSchema.safeParse({
    status: 'Cancelled',
    reason: 'Traveler requested date change',
  });
  assert.equal(validBookingStatus.success, true);

  const validSupportTicket = createSupportTicketSchema.safeParse({
    name: 'Aarav Mehta',
    email: 'aarav@example.com',
    subject: 'Need itinerary invoice copy',
    message: 'Please resend the PDF receipt for my confirmed booking.',
    priority: 'Normal',
  });
  assert.equal(validSupportTicket.success, true);

  const demoRefund = await issueRazorpayRefund({
    paymentId: 'demo_pay_abc123',
    amountInr: 120000,
  });
  assert.equal(demoRefund.refunded, false);
  assert.equal(demoRefund.status, 'Refund Required');
});

test('Demo payment attempts, user blocking, and admin payment note schemas match spec', () => {
  assert.deepEqual(Payment.schema.path('paymentMode').enumValues, ['DEMO', 'LIVE']);
  assert.deepEqual(Payment.schema.path('status').enumValues, ['SUCCESS', 'PENDING', 'FAILED', 'REFUNDED']);
  assert.ok(User.schema.path('blockedAt'));
  assert.ok(User.schema.path('blockedReason'));
  assert.ok(UserActivity.schema.path('type').enumValues.includes('admin_user_blocked'));
  assert.ok(UserActivity.schema.path('type').enumValues.includes('admin_user_unblocked'));
  assert.ok(UserActivity.schema.path('type').enumValues.includes('admin_payment_note_updated'));

  const validBlock = adminUpdateUserSchema.safeParse({
    isActive: false,
    reason: 'Suspected duplicate payment abuse',
  });
  assert.equal(validBlock.success, true);
  assert.equal(validBlock.data.reason, 'Suspected duplicate payment abuse');

  const validPaymentNote = adminPaymentNoteSchema.safeParse({
    note: 'Verified demo receipt for QA audit.',
  });
  assert.equal(validPaymentNote.success, true);

  const validDemoQrFail = verifyPaymentSchema.safeParse({
    bookingId: '65f000000000000000000001',
    mode: 'Demo',
    method: 'Demo QR',
    outcome: 'FAILED',
  });
  assert.equal(validDemoQrFail.success, true);
  assert.equal(validDemoQrFail.data.outcome, 'FAILED');
});

test('generateTicketId formats TE-TKT-YYYYMMDD-XXXXXX uniquely', () => {
  const t1 = generateTicketId();
  const t2 = generateTicketId();
  assert.match(t1, /^TE-TKT-\d{8}-[A-F0-9]{6}$/);
  assert.notEqual(t1, t2);
});

test('End-to-end DB regression: auth, demo payments, booking confirmation, QR ticket generation & cancellation invalidation', async () => {
  process.env.NODE_ENV = 'test';
  await connectDB();
  await seedIfEmpty();

  try {
    // 1. Health check reports connected DB
    const health = await invokeApp('GET', '/api/v1/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.data.database, 'connected');

    // 2. Invalid credentials return meaningful 401
    const badLogin = await invokeApp('POST', '/api/v1/auth/login', {
      email: 'elena@travelease.demo',
      password: 'WrongPassword!',
    });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.body.message, 'Invalid email or password');

    // 3. Seeded traveler login + /auth/me persistence check
    const userLogin = await invokeApp('POST', '/api/v1/auth/login', {
      email: 'elena@travelease.demo',
      password: 'TravelEase123!',
    });
    assert.equal(userLogin.status, 200);
    const userToken = userLogin.body.data.token;
    assert.ok(userToken);

    const meRes = await invokeApp('GET', '/api/v1/auth/me', {}, { authorization: `Bearer ${userToken}` });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.email, 'elena@travelease.demo');

    // 4. Demo-session IDs are cleanly rejected on live DB payment endpoints
    const demoIdReject = await invokeApp(
      'POST',
      '/api/v1/payments/create-order',
      { bookingId: 'demo_bk_123456789' },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(demoIdReject.status, 400);

    // 5. Create booking for seeded package
    const bookingRes = await invokeApp(
      'POST',
      '/api/v1/bookings',
      {
        packageId: 'bali-sacred-terraces-and-cliffside-retreat',
        departureDate: '2027-04-06',
        travelersCount: 2,
        travelersInfo: [
          { fullName: 'Elena Vance', age: 31 },
          { fullName: 'Marcus Vance', age: 33 },
        ],
        leadContact: {
          name: 'Elena Vance',
          email: 'elena@travelease.demo',
          phone: '+91 98201 44510',
        },
        couponCode: 'TRAVELEASE10',
      },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(bookingRes.status, 201);
    const booking = bookingRes.body.data;
    assert.match(booking.bookingCode, /^TE-\d{8}-[A-F0-9]{6}$/);
    assert.equal(booking.ticketId, null);

    // 6. Create payment order in Demo mode
    const bookingIdStr = String(booking._id);
    const orderRes = await invokeApp(
      'POST',
      '/api/v1/payments/create-order',
      { bookingId: bookingIdStr },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(orderRes.status, 200);
    assert.equal(orderRes.body.data.mode, 'Demo');

    // 7. Failed and Pending demo payments must NOT confirm booking or issue ticket
    const failRes = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: bookingIdStr, mode: 'Demo', method: 'Demo Card', outcome: 'FAILED' },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(failRes.status, 200);
    assert.equal(failRes.body.data.paymentStatus, 'Failed');
    assert.equal(failRes.body.data.status, 'PENDING_PAYMENT');
    assert.equal(failRes.body.data.ticketId, null);

    const pendRes = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: bookingIdStr, mode: 'Demo', method: 'Demo QR', outcome: 'PENDING' },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(pendRes.status, 200);
    assert.equal(pendRes.body.data.paymentStatus, 'Pending');
    assert.equal(pendRes.body.data.status, 'PENDING_PAYMENT');
    assert.equal(pendRes.body.data.ticketId, null);

    // 8. Successful demo payment confirms booking, records transaction, and generates QR ticketId
    const successRes = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: bookingIdStr, mode: 'Demo', method: 'Demo QR', outcome: 'SUCCESS' },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(successRes.status, 200);
    const confirmed = successRes.body.data;
    assert.equal(confirmed.status, 'Confirmed');
    assert.equal(confirmed.paymentStatus, 'Paid');
    assert.match(confirmed.razorpayPaymentId, /^DEMO-TXN-\d{8}-[A-F0-9]{6}$/);
    assert.match(confirmed.ticketId, /^TE-TKT-\d{8}-[A-F0-9]{6}$/);

    // 9. Duplicate payment submission on already-paid booking is blocked
    const dupPay = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: bookingIdStr, mode: 'Demo', method: 'Demo Card', outcome: 'SUCCESS' },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(dupPay.status, 400);

    // 10. Booking confirmation fetch by code & My Bookings & Payment History
    const byCode = await invokeApp(
      'GET',
      `/api/v1/bookings/${confirmed.bookingCode}`,
      {},
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(byCode.status, 200);
    assert.equal(byCode.body.data.ticketId, confirmed.ticketId);

    const myBookings = await invokeApp('GET', '/api/v1/bookings/my', {}, { authorization: `Bearer ${userToken}` });
    assert.equal(myBookings.status, 200);
    assert.equal(myBookings.body.data.length, 1);

    const myPayments = await invokeApp('GET', '/api/v1/payments/my', {}, { authorization: `Bearer ${userToken}` });
    assert.equal(myPayments.status, 200);
    assert.equal(myPayments.body.data.length, 3); // FAILED, PENDING, SUCCESS attempts

    // 11. Public ticket verification returns valid=true with no sensitive user/payment fields
    const verifyValid = await invokeApp('GET', `/api/v1/bookings/verify-ticket/${confirmed.ticketId}`);
    assert.equal(verifyValid.status, 200);
    assert.equal(verifyValid.body.data.valid, true);
    assert.equal(verifyValid.body.data.bookingCode, confirmed.bookingCode);
    assert.equal(verifyValid.body.data.email, undefined);
    assert.equal(verifyValid.body.data.phone, undefined);
    assert.equal(verifyValid.body.data.razorpayPaymentId, undefined);

    // 12. Admin login & admin booking/payment records inspection
    const adminLogin = await invokeApp('POST', '/api/v1/auth/admin/login', {
      email: 'admin@travelease.demo',
      password: 'AdminEase123!',
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.data.token;

    const adminBookings = await invokeApp('GET', '/api/v1/admin/bookings', {}, { authorization: `Bearer ${adminToken}` });
    assert.equal(adminBookings.status, 200);
    assert.ok(adminBookings.body.data.some((b) => b.bookingCode === confirmed.bookingCode));

    const adminPayments = await invokeApp('GET', '/api/v1/admin/payments', {}, { authorization: `Bearer ${adminToken}` });
    assert.equal(adminPayments.status, 200);
    assert.ok(adminPayments.body.data.records.some((r) => r.bookingCode === confirmed.bookingCode));

    // 13. Cancelling booking invalidates QR ticket verification
    const cancelRes = await invokeApp(
      'PATCH',
      `/api/v1/bookings/${confirmed._id}/cancel`,
      { reason: 'Testing ticket invalidation' },
      { authorization: `Bearer ${userToken}` }
    );
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.data.status, 'Cancelled');

    const verifyAfterCancel = await invokeApp('GET', `/api/v1/bookings/verify-ticket/${confirmed.ticketId}`);
    assert.equal(verifyAfterCancel.status, 200);
    assert.equal(verifyAfterCancel.body.data.valid, false);

    // 14. Newly registered normal traveller gets identical Demo Payment flow + cross-user isolation
    const regTraveler1 = await invokeApp('POST', '/api/v1/auth/register', {
      name: 'Riya Sharma',
      email: `riya.test.${Date.now()}@example.com`,
      password: 'Password123!',
    });
    assert.equal(regTraveler1.status, 201);
    const traveler1Token = regTraveler1.body.data.token;
    const traveler1Id = regTraveler1.body.data.user.id;

    const regTraveler2 = await invokeApp('POST', '/api/v1/auth/register', {
      name: 'Kabir Mehta',
      email: `kabir.test.${Date.now()}@example.com`,
      password: 'Password123!',
    });
    assert.equal(regTraveler2.status, 201);
    const traveler2Token = regTraveler2.body.data.token;

    const t1BookingRes = await invokeApp(
      'POST',
      '/api/v1/bookings',
      {
        packageId: 'glacier-express-and-zermatt-alpine-odyssey',
        departureDate: '2027-06-12',
        travelersCount: 1,
        travelersInfo: [{ fullName: 'Riya Sharma', age: 29 }],
        leadContact: {
          name: 'Riya Sharma',
          email: regTraveler1.body.data.user.email,
          phone: '+91 98201 55511',
        },
      },
      { authorization: `Bearer ${traveler1Token}` }
    );
    assert.equal(t1BookingRes.status, 201);
    const t1BookingId = String(t1BookingRes.body.data._id);

    // Cross-user isolation: Traveler 2 cannot access Traveler 1's order, verify, or status
    const crossOrder = await invokeApp(
      'POST',
      '/api/v1/payments/create-order',
      { bookingId: t1BookingId },
      { authorization: `Bearer ${traveler2Token}` }
    );
    assert.equal(crossOrder.status, 403);

    const crossVerify = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: t1BookingId, mode: 'Demo', method: 'Demo QR', outcome: 'SUCCESS' },
      { authorization: `Bearer ${traveler2Token}` }
    );
    assert.equal(crossVerify.status, 403);

    const crossStatus = await invokeApp(
      'GET',
      `/api/v1/payments/booking/${t1BookingId}/status`,
      {},
      { authorization: `Bearer ${traveler2Token}` }
    );
    assert.equal(crossStatus.status, 403);

    const t2Payments = await invokeApp(
      'GET',
      '/api/v1/payments/my',
      {},
      { authorization: `Bearer ${traveler2Token}` }
    );
    assert.equal(t2Payments.status, 200);
    assert.equal(t2Payments.body.data.length, 0);

    // Traveler 1 completes Demo Card FAILED -> Demo QR PENDING -> Demo Card SUCCESS
    const t1Order = await invokeApp(
      'POST',
      '/api/v1/payments/create-order',
      { bookingId: t1BookingId },
      { authorization: `Bearer ${traveler1Token}` }
    );
    assert.equal(t1Order.status, 200);
    assert.equal(t1Order.body.data.mode, 'Demo');

    const t1Fail = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: t1BookingId, mode: 'Demo', method: 'Demo Card', outcome: 'FAILED' },
      { authorization: `Bearer ${traveler1Token}` }
    );
    assert.equal(t1Fail.status, 200);
    assert.equal(t1Fail.body.data.paymentStatus, 'Failed');

    const t1Pend = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: t1BookingId, mode: 'Demo', method: 'Demo QR', outcome: 'PENDING' },
      { authorization: `Bearer ${traveler1Token}` }
    );
    assert.equal(t1Pend.status, 200);
    assert.equal(t1Pend.body.data.paymentStatus, 'Pending');

    const t1Success = await invokeApp(
      'POST',
      '/api/v1/payments/verify',
      { bookingId: t1BookingId, mode: 'Demo', method: 'Demo Card', outcome: 'SUCCESS' },
      { authorization: `Bearer ${traveler1Token}` }
    );
    assert.equal(t1Success.status, 200);
    assert.equal(t1Success.body.data.paymentStatus, 'Paid');
    assert.equal(t1Success.body.data.status, 'Confirmed');
    assert.equal(String(t1Success.body.data.latestPayment.user), String(traveler1Id));

    const t1Payments = await invokeApp(
      'GET',
      '/api/v1/payments/my',
      {},
      { authorization: `Bearer ${traveler1Token}` }
    );
    assert.equal(t1Payments.status, 200);
    assert.equal(t1Payments.body.data.length, 3);
    const txnIds = new Set(t1Payments.body.data.map((r) => r.transactionId));
    assert.equal(txnIds.size, 3);
  } finally {
    await disconnectDB();
  }
});
