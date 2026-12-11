import { Router } from 'express';
import {
  createOrder,
  getBookingPaymentStatus,
  getMyPayments,
  verifyPayment,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, verifyPaymentSchema } from '../validators/paymentValidator.js';

const router = Router();
router.use(protect);

router.get('/my', getMyPayments);
router.post('/create-order', validate(createOrderSchema), createOrder);
router.post('/verify', validate(verifyPaymentSchema), verifyPayment);
router.get('/booking/:bookingId/status', getBookingPaymentStatus);

export default router;
