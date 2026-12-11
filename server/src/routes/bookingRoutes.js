import { Router } from 'express';
import {
  cancelMyBooking,
  createBooking,
  getBookingByCode,
  getMyBookings,
  updateMySavedBooking,
  verifyTicketById,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  cancelBookingSchema,
  createBookingSchema,
  updateBookingSchema,
} from '../validators/bookingValidator.js';

const router = Router();

// Public safe ticket verification endpoint (contains no sensitive user or payment data)
router.get('/verify-ticket/:ticketId', verifyTicketById);

router.use(protect);

router.post('/', validate(createBookingSchema), createBooking);
router.get('/my', getMyBookings);
router.get('/:code', getBookingByCode);
router.patch('/:id', validate(updateBookingSchema), updateMySavedBooking);
router.patch('/:id/cancel', validate(cancelBookingSchema), cancelMyBooking);

export default router;
