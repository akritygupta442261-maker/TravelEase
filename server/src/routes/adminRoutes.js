import { Router } from 'express';
import {
  adminCreateCoupon,
  adminCreateDestination,
  adminCreatePackage,
  adminDeleteCoupon,
  adminDeleteDestination,
  adminDeletePackage,
  adminDeleteReview,
  adminGetActivities,
  adminGetAnalytics,
  adminGetBookings,
  adminGetCoupons,
  adminGetPayments,
  adminGetReviews,
  adminGetUsers,
  adminToggleCoupon,
  adminUpdateBookingStatus,
  adminUpdateDestination,
  adminUpdatePackage,
  adminUpdateUser,
  getAdminOverview,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  adminBookingStatusSchema,
  adminCouponSchema,
  adminDestinationSchema,
  adminPackageSchema,
  adminUpdateDestinationSchema,
  adminUpdatePackageSchema,
  adminUpdateUserSchema,
} from '../validators/adminValidator.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/payments', adminGetPayments);
router.get('/activities', adminGetActivities);
router.get('/analytics', adminGetAnalytics);

router.post('/destinations', validate(adminDestinationSchema), adminCreateDestination);
router.patch('/destinations/:id', validate(adminUpdateDestinationSchema), adminUpdateDestination);
router.delete('/destinations/:id', adminDeleteDestination);

router.post('/packages', validate(adminPackageSchema), adminCreatePackage);
router.patch('/packages/:id', validate(adminUpdatePackageSchema), adminUpdatePackage);
router.delete('/packages/:id', adminDeletePackage);

router.get('/bookings', adminGetBookings);
router.patch('/bookings/:id/status', validate(adminBookingStatusSchema), adminUpdateBookingStatus);

router.get('/users', adminGetUsers);
router.patch('/users/:id', validate(adminUpdateUserSchema), adminUpdateUser);

router.get('/reviews', adminGetReviews);
router.delete('/reviews/:id', adminDeleteReview);

router.get('/coupons', adminGetCoupons);
router.post('/coupons', validate(adminCouponSchema), adminCreateCoupon);
router.patch('/coupons/:id', adminToggleCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

export default router;
