import { Router } from 'express';
import { getPackageBySlug, getPackages } from '../controllers/packageController.js';
import { validate } from '../middleware/validate.js';
import { packageQuerySchema } from '../validators/packageValidator.js';

const router = Router();
router.get('/', validate(packageQuerySchema, 'query'), getPackages);
router.get('/:slug', getPackageBySlug);

export default router;
