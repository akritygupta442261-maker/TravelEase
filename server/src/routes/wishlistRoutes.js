import { Router } from 'express';
import {
  getWishlist,
  removeWishlistItem,
  toggleWishlistItem,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { toggleWishlistSchema } from '../validators/wishlistValidator.js';

const router = Router();
router.use(protect);

router.get('/', getWishlist);
router.post('/toggle', validate(toggleWishlistSchema), toggleWishlistItem);
router.delete('/:itemType/:itemId', removeWishlistItem);

export default router;
