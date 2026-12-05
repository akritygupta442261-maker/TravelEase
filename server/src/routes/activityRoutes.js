import { Router } from 'express';
import { trackActivity } from '../controllers/activityController.js';

const router = Router();

router.post('/track', trackActivity);

export default router;
