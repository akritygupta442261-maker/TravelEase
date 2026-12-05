import api from './api';

const ACTIVITY_LOG_KEY = 'travelease_activity_log_v1';
const SESSION_KEY = 'travelease_session_id_v1';
const MAX_LOCAL_EVENTS = 250;

function getSessionId() {
  try {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return 'sess_local';
  }
}

export function readLocalActivities() {
  try {
    const raw = localStorage.getItem(ACTIVITY_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function appendLocalActivity(entry) {
  try {
    const existing = readLocalActivities();
    const next = [entry, ...existing].slice(0, MAX_LOCAL_EVENTS);
    localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Records user interactions to local storage (for demo/offline inspection) and
 * fires a non-blocking API request when backend services are available.
 */
export function trackUserActivity({
  type,
  targetType = 'other',
  targetId = '',
  targetSlug = '',
  targetName = '',
  metadata = {},
  user = null,
}) {
  if (user?.role === 'admin') return;

  const sessionId = getSessionId();
  const entry = {
    _id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    targetType,
    targetId: targetId ? String(targetId) : '',
    targetSlug: targetSlug || '',
    targetName: targetName || '',
    metadata,
    user: user ? { _id: user.id || user._id, name: user.name, email: user.email, role: user.role } : null,
    userName: user?.name || 'Guest Traveler',
    userEmail: user?.email || '',
    sessionId,
    createdAt: new Date().toISOString(),
  };

  appendLocalActivity(entry);

  // Backend already records auth/wishlist/booking/payment natively on dedicated routes;
  // only forward view/search/checkout-start telemetry to /activity/track.
  const remoteTrackTypes = ['search', 'destination_view', 'package_view', 'booking_started'];
  if (!remoteTrackTypes.includes(type)) return;

  const token = localStorage.getItem('travelease_token');
  if (token && token.startsWith('demo_token_')) return;

  api
    .post('/activity/track', {
      type,
      targetType,
      targetId: entry.targetId,
      targetSlug: entry.targetSlug,
      targetName: entry.targetName,
      sessionId,
      metadata,
    })
    .catch(() => {});
}
