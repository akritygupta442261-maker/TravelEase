import { useMemo, useState } from 'react';
import { MessageSquare, Search, Star, Tag, Trash2 } from 'lucide-react';
import { EmptyState, StatusBadge, formatAdminDate } from './AdminShared';

export function AdminReviewsTab({ reviews = [], onDeleteReview }) {
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState(0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (minRating > 0 && Number(r.rating) < minRating) return false;
      if (q) {
        const hay = `${r.authorName || ''} ${r.comment || ''} ${r.destination?.name || ''} ${r.package?.title || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, search, minRating]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2.5 font-editorial text-3xl font-medium text-ocean-950">
          <MessageSquare className="h-6 w-6 text-gold-600" /> Reviews Moderation ({filtered.length})
        </h2>
        <p className="mt-1 text-sm text-ink-500">Monitor traveler feedback across destinations and packages.</p>
      </div>

      <div className="grid gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-4 shadow-card sm:grid-cols-12">
        <div className="flex items-center gap-2.5 rounded-2xl bg-sand-100/80 px-4 py-2.5 sm:col-span-8">
          <Search className="h-4 w-4 text-ocean-800" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reviews by author, comment, or destination..."
            aria-label="Search reviews"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>
        <select
          value={minRating}
          onChange={(e) => setMinRating(Number(e.target.value))}
          aria-label="Filter reviews by minimum rating"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 sm:col-span-4"
        >
          <option value={0}>All Ratings</option>
          <option value={5}>5 Stars Only</option>
          <option value={4}>4+ Stars</option>
          <option value={3}>3+ Stars</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No reviews found" description="Reviews submitted by travelers appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((rev) => (
            <div key={rev._id} className="flex items-start justify-between gap-4 rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-ocean-950">{rev.authorName}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-400/20 px-2.5 py-0.5 text-xs font-semibold text-ocean-950">
                    <Star className="h-3 w-3 fill-gold-500 text-gold-500" /> {rev.rating}
                  </span>
                </div>
                {(rev.destination?.name || rev.package?.title) && (
                  <p className="mt-0.5 text-xs font-medium text-ocean-700">
                    {rev.destination?.name || rev.package?.title}
                  </p>
                )}
                <p className="mt-2 text-xs leading-relaxed text-ink-600">{rev.comment}</p>
                {rev.createdAt && <p className="mt-2 text-[11px] text-ink-400">{formatAdminDate(rev.createdAt)}</p>}
              </div>
              <button
                type="button"
                onClick={() => onDeleteReview(rev._id)}
                aria-label={`Delete review by ${rev.authorName}`}
                className="shrink-0 rounded-full border border-red-200 p-2 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminCouponsTab({ coupons = [], onCreateCoupon, onToggleCoupon, onDeleteCoupon }) {
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percent',
    discountValue: 15,
    minOrderAmount: 50000,
    usageLimit: 500,
    expiresAt: '2028-12-31',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onCreateCoupon(form);
    setForm({
      code: '',
      description: '',
      discountType: 'percent',
      discountValue: 15,
      minOrderAmount: 50000,
      usageLimit: 500,
      expiresAt: '2028-12-31',
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <h2 className="flex items-center gap-2 font-editorial text-3xl font-medium text-ocean-950">
          <Tag className="h-6 w-6 text-gold-600" /> Create Coupon
        </h2>
        <form onSubmit={handleSubmit} className="grid gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="CODE (e.g. DIWALI15)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            className="rounded-xl border border-ink-900/15 bg-ivory-100 px-3.5 py-2.5 text-xs uppercase"
          />
          <input
            type="text"
            required
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-xl border border-ink-900/15 bg-ivory-100 px-3.5 py-2.5 text-xs"
          />
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value })}
            className="rounded-xl border border-ink-900/15 bg-ivory-100 px-3.5 py-2.5 text-xs"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
          <input
            type="number"
            min={1}
            required
            placeholder="Value"
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
            className="rounded-xl border border-ink-900/15 bg-ivory-100 px-3.5 py-2.5 text-xs"
          />
          <input
            type="number"
            min={0}
            required
            placeholder="Min Order (INR)"
            value={form.minOrderAmount}
            onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
            className="rounded-xl border border-ink-900/15 bg-ivory-100 px-3.5 py-2.5 text-xs"
          />
          <input
            type="date"
            required
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            className="rounded-xl border border-ink-900/15 bg-ivory-100 px-3.5 py-2.5 text-xs"
          />
          <button type="submit" className="rounded-full bg-ocean-900 py-3 text-xs font-semibold uppercase tracking-wider text-ivory-50 sm:col-span-2">
            Create Coupon
          </button>
        </form>
      </div>

      <div className="space-y-4 lg:col-span-7">
        <h2 className="font-editorial text-3xl font-medium text-ocean-950">Active &amp; Scheduled Coupons ({coupons.length})</h2>
        {coupons.length === 0 ? (
          <EmptyState title="No coupons configured" description="Create a promotional code on the left." />
        ) : (
          <div className="space-y-3">
            {coupons.map((c) => (
              <div key={c._id} className="flex flex-col justify-between gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm font-bold text-ocean-950">{c.code}</p>
                    <StatusBadge label={c.isActive ? 'Active' : 'Paused'} />
                  </div>
                  <p className="mt-1 text-xs text-ink-600">{c.description}</p>
                  <p className="mt-1 text-[11px] text-ink-400">
                    Used {c.usedCount || 0} / {c.usageLimit || '∞'} · Expires {formatAdminDate(c.expiresAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleCoupon(c._id)}
                    className="rounded-full border border-ink-900/15 px-3.5 py-1.5 text-xs font-semibold text-ocean-900 hover:bg-sand-100"
                  >
                    {c.isActive ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCoupon(c._id)}
                    aria-label={`Delete coupon ${c.code}`}
                    className="rounded-full border border-red-200 p-2 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
