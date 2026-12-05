import UserActivity from '../models/UserActivity.js';

/**
 * Safely persists a user activity record without interrupting primary workflows.
 */
export async function logUserActivity({
  user = null,
  sessionId = '',
  type,
  targetType = 'other',
  targetId = '',
  targetSlug = '',
  targetName = '',
  metadata = {},
}) {
  try {
    await UserActivity.create({
      user: user?._id || null,
      userName: user?.name || 'Guest Traveler',
      userEmail: user?.email || '',
      sessionId,
      type,
      targetType,
      targetId: targetId ? String(targetId) : '',
      targetSlug: targetSlug || '',
      targetName: targetName || '',
      metadata,
    });
  } catch {
    // Non-critical telemetry must never break user-facing requests
  }
}
