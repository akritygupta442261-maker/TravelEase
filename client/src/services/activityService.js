import api from './api';
import { DESTINATIONS } from '../data/catalogData';

const ACTIVITY_LOG_KEY = 'travelease_activity_log_v1';
const SESSION_KEY = 'travelease_session_id_v1';
const MAX_LOCAL_EVENTS = 250;
const DEDUPED_TYPES = new Set(['destination_view', 'package_view', 'booking_started']);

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
    const filtered =
      DEDUPED_TYPES.has(entry.type) && (entry.targetSlug || entry.targetId)
        ? existing.filter(
            (e) =>
              !(
                e.type === entry.type &&
                ((entry.targetSlug && e.targetSlug === entry.targetSlug) ||
                  (!entry.targetSlug && entry.targetId && e.targetId === entry.targetId))
              )
          )
        : existing;
    const next = [entry, ...filtered].slice(0, MAX_LOCAL_EVENTS);
    localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function splitDestName(raw = '') {
  const parts = String(raw || '').split(',').map((p) => p.trim()).filter(Boolean);
  return { name: parts[0] || raw || 'Destination', country: parts.slice(1).join(', ') || '' };
}

function resolveCatalogDest({ slug, id, name }) {
  if (slug) {
    const bySlug = DESTINATIONS.find((d) => d.slug === slug);
    if (bySlug) return bySlug;
  }
  if (id) {
    const byId = DESTINATIONS.find((d) => d.id === id || d._id === id);
    if (byId) return byId;
  }
  if (name) {
    const lower = name.toLowerCase();
    return DESTINATIONS.find((d) => lower.includes(d.name.toLowerCase())) || null;
  }
  return null;
}

export async function fetchMyDestinationsActivity({ savedIds = [], bookings = [], isDemo = false } = {}) {
  const savedDestinations = DESTINATIONS.filter((d) => savedIds.includes(d.id) || savedIds.includes(d._id)).map(
    (d) => ({
      id: `sv-${d.id}`,
      destinationId: d.id,
      name: d.name,
      country: d.country,
      slug: d.slug,
      image: d.image,
      status: 'Saved Destination',
      updatedAt: new Date().toISOString(),
      removable: false,
    })
  );

  const localEvents = readLocalActivities();
  const buildLocalSummary = () => {
    const rvMap = new Map();
    const psMap = new Map();

    localEvents.forEach((act) => {
      if (act.type === 'destination_view') {
        const dest = resolveCatalogDest({
          slug: act.targetSlug,
          id: act.targetId,
          name: act.targetName,
        });
        const parsed = splitDestName(act.targetName);
        const key = dest?.slug || act.targetSlug || act.targetName;
        if (!key || rvMap.has(key)) return;
        rvMap.set(key, {
          id: `rv-${act._id}`,
          activityId: act._id,
          destinationId: dest?.id || act.targetId || '',
          name: dest?.name || parsed.name,
          country: dest?.country || act.metadata?.country || parsed.country,
          slug: dest?.slug || act.targetSlug,
          image: dest?.image || act.metadata?.image || '',
          status: 'Recently Viewed',
          updatedAt: act.createdAt,
          removable: true,
        });
      } else if (act.type === 'package_view' || act.type === 'booking_started') {
        const dest = resolveCatalogDest({
          slug: act.metadata?.destinationSlug,
          name: act.metadata?.destination || act.targetName,
        });
        const parsed = splitDestName(act.metadata?.destination || '');
        const key = act.targetSlug || act.targetId || act.targetName;
        if (!key || psMap.has(key)) return;
        psMap.set(key, {
          id: `ps-${act._id}`,
          activityId: act._id,
          destinationId: dest?.id || '',
          name: dest?.name || parsed.name || act.targetName,
          country: dest?.country || parsed.country,
          slug: dest?.slug || act.metadata?.destinationSlug || '',
          packageSlug: act.targetSlug || '',
          packageTitle: act.targetName || '',
          image: dest?.image || act.metadata?.image || '',
          status: act.type === 'booking_started' ? 'Checkout Selected' : 'Package Selected',
          updatedAt: act.createdAt,
          removable: true,
        });
      }
    });

    const bookedMap = new Map();
    bookings
      .filter(
        (b) =>
          String(b?.status || '').toUpperCase() === 'CONFIRMED' &&
          String(b?.paymentStatus || '').toUpperCase() === 'PAID'
      )
      .forEach((bk) => {
        const dest = resolveCatalogDest({
          slug: bk.package?.destinationSlug,
          name: bk.destinationName || bk.package?.destinationName,
        });
        const parsed = splitDestName(bk.destinationName || bk.package?.destinationName || '');
        const key = dest?.slug || bk.destinationName || bk._id;
        if (!key || bookedMap.has(key)) return;
        bookedMap.set(key, {
          id: `bk-${bk._id}`,
          bookingId: bk._id,
          bookingCode: bk.bookingCode,
          destinationId: dest?.id || '',
          name: dest?.name || parsed.name,
          country: dest?.country || parsed.country,
          slug: dest?.slug || bk.package?.destinationSlug || '',
          packageTitle: bk.package?.title || bk.destinationName,
          image: dest?.image || bk.package?.image || '',
          status: 'Booked Destination',
          updatedAt: bk.confirmedAt || bk.updatedAt || bk.createdAt,
          removable: false,
        });
      });

    return {
      recentlyViewed: Array.from(rvMap.values()),
      savedDestinations,
      packageSelected: Array.from(psMap.values()),
      bookedDestinations: Array.from(bookedMap.values()),
    };
  };

  if (!isDemo) {
    try {
      const { data } = await api.get('/activity/my');
      const remote = data?.data;
      if (remote) {
        return {
          recentlyViewed: remote.recentlyViewed || [],
          savedDestinations:
            remote.savedDestinations?.length > 0 ? remote.savedDestinations : savedDestinations,
          packageSelected: remote.packageSelected || [],
          bookedDestinations: remote.bookedDestinations || [],
        };
      }
    } catch {
      // Fallback to local tracked summary when offline
    }
  }

  return buildLocalSummary();
}

export async function removeMyDestinationActivity(item, { isDemo = false } = {}) {
  if (item?.targetSlug || item?.slug || item?.packageSlug || item?.activityId) {
    try {
      const targetSlug = item.packageSlug || item.slug || '';
      const filtered = readLocalActivities().filter((e) => {
        if (item.activityId && e._id === item.activityId) return false;
        if (targetSlug && e.targetSlug === targetSlug) {
          if (item.status === 'Recently Viewed' && e.type === 'destination_view') return false;
          if (
            (item.status === 'Package Selected' || item.status === 'Checkout Selected') &&
            (e.type === 'package_view' || e.type === 'booking_started')
          ) {
            return false;
          }
        }
        return true;
      });
      localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(filtered));
    } catch {
      // Ignore storage error
    }
  }

  if (!isDemo && item?.activityId && !String(item.activityId).startsWith('act_')) {
    await api.delete(`/activity/${item.activityId}`);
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
