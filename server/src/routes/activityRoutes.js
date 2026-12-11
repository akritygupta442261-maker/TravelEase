import { Router } from 'express';
import {
  deleteMyActivity,
  getMyDestinationsActivity,
  trackActivity,
} from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/track', trackActivity);
router.get('/my', protect, getMyDestinationsActivity);
router.delete('/:id', protect, deleteMyActivity);

export default router;
