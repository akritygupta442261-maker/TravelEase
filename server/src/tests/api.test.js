import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import app from '../app.js';
import { authorize } from '../middleware/authMiddleware.js';
import { canCancelBooking, generateBookingCode } from '../services/bookingService.js';
import { createPaymentOrder } from '../services/paymentService.js';
import { destinationQuerySchema } from '../validators/destinationValidator.js';

function invokeApp(method, url, body = {}) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = { 'content-type': 'application/json' };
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
    ['POST', '/api/v1/payments/create-order'],
    ['POST', '/api/v1/reviews'],
    ['GET', '/api/v1/admin/overview'],
    ['GET', '/api/v1/admin/users'],
    ['GET', '/api/v1/admin/bookings'],
    ['GET', '/api/v1/admin/payments'],
    ['GET', '/api/v1/admin/activities'],
    ['GET', '/api/v1/admin/analytics'],
  ];

  for (const [method, path] of protectedPaths) {
    const res = await invokeApp(method, path, {});
    assert.equal(res.status, 401, `${method} ${path} should require authentication`);
  }
});
