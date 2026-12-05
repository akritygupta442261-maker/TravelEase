import api from './api';

const DEMO_REVIEWS_KEY = 'travelease_demo_reviews_v1';

function readDemoReviews() {
  try {
    const raw = localStorage.getItem(DEMO_REVIEWS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeDemoReviews(list) {
  localStorage.setItem(DEMO_REVIEWS_KEY, JSON.stringify(list));
}

export function computeReviewStats(reviews) {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(r.rating || 5)));
    distribution[star] += 1;
    sum += Number(r.rating || 5);
  }
  const totalCount = reviews.length;
  const averageRating = totalCount ? Number((sum / totalCount).toFixed(2)) : 0;
  return { averageRating, totalCount, distribution };
}

export async function fetchTargetReviews({ destinationId, packageId, seedReviews = [], isDemo }) {
  if (!isDemo && destinationId && /^[a-f\d]{24}$/i.test(destinationId)) {
    try {
      const { data } = await api.get('/reviews', { params: { destinationId, packageId } });
      if (data?.data?.reviews) return data.data;
    } catch {
      // Fallback gracefully
    }
  }
  const localUserReviews = readDemoReviews().filter(
    (r) =>
      (destinationId && r.destinationId === destinationId) ||
      (packageId && r.packageId === packageId)
  );
  const combined = [...localUserReviews, ...seedReviews];
  return { reviews: combined, stats: computeReviewStats(combined) };
}

export async function fetchMyReviews({ isDemo, userId }) {
  if (!isDemo) {
    try {
      const { data } = await api.get('/reviews/my');
      return data.data || [];
    } catch {
      // Fallback
    }
  }
  return readDemoReviews().filter((r) => r.userId === userId);
}

export async function submitReview(payload, { isDemo, user }) {
  if (!isDemo) {
    const { data } = await api.post('/reviews', payload);
    return data.data;
  }
  const created = {
    _id: `rev_${Date.now()}`,
    id: `rev_${Date.now()}`,
    userId: user?.id,
    author: user?.name || 'TravelEase Guest',
    authorName: user?.name || 'TravelEase Guest',
    date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    rating: Number(payload.rating),
    title: payload.title || '',
    comment: payload.comment,
    tripType: payload.tripType || 'Curated Journey',
    photos: payload.photos || [],
    destinationId: payload.destinationId,
    packageId: payload.packageId,
    targetTitle: payload.targetTitle || '',
    isVerified: true,
    createdAt: new Date().toISOString(),
  };
  writeDemoReviews([created, ...readDemoReviews()]);
  return created;
}

export async function editReview(reviewId, payload, { isDemo }) {
  if (!isDemo) {
    const { data } = await api.patch(`/reviews/${reviewId}`, payload);
    return data.data;
  }
  const list = readDemoReviews().map((r) =>
    r._id === reviewId || r.id === reviewId ? { ...r, ...payload } : r
  );
  writeDemoReviews(list);
  return list.find((r) => r._id === reviewId || r.id === reviewId);
}

export async function removeReview(reviewId, { isDemo }) {
  if (!isDemo) {
    await api.delete(`/reviews/${reviewId}`);
    return;
  }
  writeDemoReviews(readDemoReviews().filter((r) => r._id !== reviewId && r.id !== reviewId));
}
