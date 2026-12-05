import Newsletter from '../models/Newsletter.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email, source } = req.body;
  const existing = await Newsletter.findOne({ email: email.toLowerCase() });

  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      await existing.save();
    }
    return sendSuccess(res, {
      statusCode: 200,
      message: 'You are already subscribed to TravelEase Dispatch',
      data: { email: existing.email },
    });
  }

  const subscriber = await Newsletter.create({ email: email.toLowerCase(), source });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subscribed to TravelEase Dispatch',
    data: { email: subscriber.email },
  });
});
