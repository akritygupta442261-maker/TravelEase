import { Router } from 'express';
import {
  cancelMyBooking,
  createBooking,
  getBookingByCode,
  getMyBookings,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { cancelBookingSchema, createBookingSchema } from '../validators/bookingValidator.js';

const router = Router();
router.use(protect);

router.post('/', validate(createBookingSchema), createBooking);
router.get('/my', getMyBookings);
router.get('/:code', getBookingByCode);
router.patch('/:id/cancel', validate(cancelBookingSchema), cancelMyBooking);

export default router;
