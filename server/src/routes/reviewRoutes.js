import { Router } from 'express';
import {
  createReview,
  deleteReview,
  getMyReviews,
  getReviews,
  updateReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { createReviewSchema, updateReviewSchema } from '../validators/reviewValidator.js';

const router = Router();
router.get('/', getReviews);
router.get('/my', protect, getMyReviews);
router.post('/', protect, validate(createReviewSchema), createReview);
router.patch('/:id', protect, validate(updateReviewSchema), updateReview);
router.delete('/:id', protect, deleteReview);

export default router;
