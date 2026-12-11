import UserActivity from '../models/UserActivity.js';

const DEDUPED_ACTIVITY_TYPES = new Set([
  'destination_view',
  'package_view',
  'booking_started',
]);

/**
 * Safely persists a user activity record without interrupting primary workflows.
 * View and selection events are deduplicated per user/session + target so
 * repeated views update timestamps rather than creating duplicate entries.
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
    const normalizedTargetId = targetId ? String(targetId) : '';
    const normalizedSlug = targetSlug || '';
    const actorRole = user?.role === 'admin' ? 'admin' : user?._id ? 'user' : 'guest';

    if (DEDUPED_ACTIVITY_TYPES.has(type) && (normalizedSlug || normalizedTargetId)) {
      const identityFilter = user?._id
        ? { user: user._id }
        : { user: null, sessionId: sessionId || '' };
      const targetFilter = normalizedSlug
        ? { targetSlug: normalizedSlug }
        : { targetId: normalizedTargetId };

      await UserActivity.findOneAndUpdate(
        { ...identityFilter, type, ...targetFilter },
        {
          $set: {
            userName: user?.name || 'Guest Traveler',
            userEmail: user?.email || '',
            actorRole,
            targetType,
            targetId: normalizedTargetId,
            targetSlug: normalizedSlug,
            targetName: targetName || '',
            metadata,
            updatedAt: new Date(),
          },
          $setOnInsert: {
            user: user?._id || null,
            sessionId: user?._id ? '' : sessionId || '',
            type,
          },
        },
        { upsert: true, new: true }
      );
      return;
    }

    await UserActivity.create({
      user: user?._id || null,
      userName: user?.name || 'Guest Traveler',
      userEmail: user?.email || '',
      sessionId,
      actorRole,
      type,
      targetType,
      targetId: normalizedTargetId,
      targetSlug: normalizedSlug,
      targetName: targetName || '',
      metadata,
    });
  } catch {
    // Non-critical telemetry must never break user-facing requests
  }
}
