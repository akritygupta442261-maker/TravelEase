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
  adminGetPackages,
  adminGetPayments,
  adminGetReviews,
  adminGetSupportTickets,
  adminGetUsers,
  adminModerateReview,
  adminReplySupportTicket,
  adminToggleCoupon,
  adminUpdateBookingStatus,
  adminUpdateDestination,
  adminUpdatePackage,
  adminUpdatePaymentNote,
  adminUpdateSupportStatus,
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
  adminPaymentNoteSchema,
  adminReviewModerationSchema,
  adminUpdateDestinationSchema,
  adminUpdatePackageSchema,
  adminUpdateUserSchema,
} from '../validators/adminValidator.js';
import { adminSupportStatusSchema, supportReplySchema } from '../validators/supportValidator.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/payments', adminGetPayments);
router.patch('/payments/:bookingId/note', validate(adminPaymentNoteSchema), adminUpdatePaymentNote);
router.get('/activities', adminGetActivities);
router.get('/analytics', adminGetAnalytics);

router.post('/destinations', validate(adminDestinationSchema), adminCreateDestination);
router.patch('/destinations/:id', validate(adminUpdateDestinationSchema), adminUpdateDestination);
router.delete('/destinations/:id', adminDeleteDestination);

router.get('/packages', adminGetPackages);
router.post('/packages', validate(adminPackageSchema), adminCreatePackage);
router.patch('/packages/:id', validate(adminUpdatePackageSchema), adminUpdatePackage);
router.delete('/packages/:id', adminDeletePackage);

router.get('/bookings', adminGetBookings);
router.patch('/bookings/:id/status', validate(adminBookingStatusSchema), adminUpdateBookingStatus);

router.get('/users', adminGetUsers);
router.patch('/users/:id', validate(adminUpdateUserSchema), adminUpdateUser);

router.get('/reviews', adminGetReviews);
router.patch('/reviews/:id/moderate', validate(adminReviewModerationSchema), adminModerateReview);
router.delete('/reviews/:id', adminDeleteReview);

router.get('/support', adminGetSupportTickets);
router.patch('/support/:id/status', validate(adminSupportStatusSchema), adminUpdateSupportStatus);
router.post('/support/:id/reply', validate(supportReplySchema), adminReplySupportTicket);

router.get('/coupons', adminGetCoupons);
router.post('/coupons', validate(adminCouponSchema), adminCreateCoupon);
router.patch('/coupons/:id', adminToggleCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

export default router;
