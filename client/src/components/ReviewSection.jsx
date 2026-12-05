import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { editReview, fetchTargetReviews, removeReview, submitReview } from '../services/reviewService';
import ReviewCard from './ReviewCard';

export default function ReviewSection({ destinationId, packageId, targetTitle, seedReviews = [] }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const isDemo = !user || Boolean(user?.isDemoSession);

  const [reviews, setReviews] = useState(seedReviews);
  const [stats, setStats] = useState({
    averageRating: 4.9,
    totalCount: seedReviews.length,
    distribution: { 5: seedReviews.length, 4: 0, 3: 0, 2: 0, 1: 0 },
  });

  const [editingId, setEditingId] = useState(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const res = await fetchTargetReviews({ destinationId, packageId, seedReviews, isDemo });
    setReviews(res.reviews);
    setStats(res.stats);
  }, [destinationId, packageId, seedReviews, isDemo]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setEditingId(null);
    setRating(5);
    setTitle('');
    setComment('');
    setPhotoUrl('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (comment.trim().length < 10) {
      showToast({ type: 'error', title: 'Review too short', description: 'Please share at least 10 characters.' });
      return;
    }
    setSubmitting(true);
    try {
      const photos = photoUrl.trim() ? [photoUrl.trim()] : [];
      if (editingId) {
        await editReview(editingId, { rating, title, comment, photos }, { isDemo });
        showToast({ type: 'success', title: 'Review updated' });
      } else {
        await submitReview({ destinationId, packageId, targetTitle, rating, title, comment, photos }, { isDemo, user });
        showToast({ type: 'success', title: 'Review published' });
      }
      resetForm();
      load();
    } catch (err) {
      showToast({ type: 'error', title: 'Unable to publish', description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (review) => {
    try {
      await removeReview(review._id || review.id, { isDemo });
      showToast({ type: 'info', title: 'Review deleted' });
      load();
    } catch (err) {
      showToast({ type: 'error', title: 'Delete failed', description: err.message });
    }
  };

  const startEdit = (review) => {
    setEditingId(review._id || review.id);
    setRating(review.rating);
    setTitle(review.title || '');
    setComment(review.comment || '');
    setPhotoUrl(review.photos?.[0] || '');
  };

  return (
    <section className="space-y-6">
      <h2 className="font-editorial text-3xl font-medium text-ocean-950">Traveler Ratings &amp; Reflections</h2>

      <div className="grid gap-6 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:grid-cols-12 sm:items-center">
        <div className="text-center sm:col-span-4 sm:border-r sm:border-ink-900/10 sm:pr-6">
          <p className="font-editorial text-5xl font-semibold text-ocean-950">{stats.averageRating || '4.9'}</p>
          <div className="mt-2 flex justify-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-gold-500 text-gold-500" />)}
          </div>
          <p className="mt-1.5 text-xs text-ink-500">Based on {stats.totalCount} {stats.totalCount === 1 ? 'review' : 'reviews'}</p>
        </div>
        <div className="space-y-2 sm:col-span-8">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = stats.distribution[star] || 0;
            const pct = stats.totalCount ? Math.round((count / stats.totalCount) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-8 font-semibold text-ocean-950">{star} ★</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-200">
                  <div className="h-full rounded-full bg-gold-500 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-10 text-right text-ink-400">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-ink-900/10 bg-sand-100/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-editorial text-2xl font-semibold text-ocean-950">
              {editingId ? 'Edit Your Review' : `Share Your ${targetTitle} Experience`}
            </h3>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" onClick={() => setRating(star)} aria-label={`Rate ${star} stars`} className="p-1 transition hover:scale-110">
                  <Star className={`h-5 w-5 ${star <= rating ? 'fill-gold-500 text-gold-500' : 'text-sand-300'}`} />
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Headline (e.g. Serene dawn temple walk)" className="rounded-2xl border border-ink-900/10 bg-ivory-50 px-4 py-2.5 text-sm focus:border-ocean-800 focus:outline-none" />
            <input type="url" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="Optional photo URL (https://...)" className="rounded-2xl border border-ink-900/10 bg-ivory-50 px-4 py-2.5 text-sm focus:border-ocean-800 focus:outline-none" />
          </div>
          <textarea rows={3} required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Describe your accommodations, local guide, and standout moments..." className="w-full rounded-2xl border border-ink-900/10 bg-ivory-50 px-4 py-3 text-sm focus:border-ocean-800 focus:outline-none" />
          <div className="flex items-center gap-3">
            <button type="submit" disabled={submitting} className="rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50 hover:bg-ocean-800">
              {submitting ? 'Publishing...' : editingId ? 'Save Changes' : 'Publish Review'}
            </button>
            {editingId && <button type="button" onClick={resetForm} className="rounded-full border border-ink-900/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider">Cancel Edit</button>}
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-ink-900/10 bg-sand-100/70 p-5">
          <p className="text-sm text-ink-700">Have you traveled here with TravelEase? Sign in to share a verified review.</p>
          <Link to="/login" className="rounded-full bg-ocean-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50">Sign In to Review</Link>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {reviews.map((rev) => {
          const isOwner = Boolean(user) && (rev.userId === user.id || rev.user === user.id || user.role === 'admin');
          return <ReviewCard key={rev._id || rev.id} review={rev} canModify={isOwner} onEdit={startEdit} onDelete={handleDelete} />;
        })}
      </div>
    </section>
  );
}
