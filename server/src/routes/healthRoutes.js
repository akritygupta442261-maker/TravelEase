import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();
router.get('/', (_req, res) => {
  sendSuccess(res, {
    message: 'TravelEase API is operational',
    data: {
      service: 'travelease-api',
      database: getDbStatus(),
      currency: 'INR',
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
