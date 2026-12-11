import { Router } from 'express';
import {
  createSupportTicket,
  getMySupportTickets,
  replyToMySupportTicket,
} from '../controllers/supportController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { createSupportTicketSchema, supportReplySchema } from '../validators/supportValidator.js';

const router = Router();

router.post('/', validate(createSupportTicketSchema), createSupportTicket);
router.get('/my', protect, getMySupportTickets);
router.post('/:id/reply', protect, validate(supportReplySchema), replyToMySupportTicket);

export default router;
