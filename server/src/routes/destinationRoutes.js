import { Router } from 'express';
import { getDestinationBySlug, getDestinations } from '../controllers/destinationController.js';
import { validate } from '../middleware/validate.js';
import { destinationQuerySchema } from '../validators/destinationValidator.js';

const router = Router();
router.get('/', validate(destinationQuerySchema, 'query'), getDestinations);
router.get('/:slug', getDestinationBySlug);

export default router;
