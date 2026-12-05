import { Router } from 'express';
import { listActiveCoupons, validateCoupon } from '../controllers/couponController.js';
import { validate } from '../middleware/validate.js';
import { validateCouponSchema } from '../validators/couponValidator.js';

const router = Router();
router.get('/', listActiveCoupons);
router.post('/validate', validate(validateCouponSchema, 'body'), validateCoupon);

export default router;
