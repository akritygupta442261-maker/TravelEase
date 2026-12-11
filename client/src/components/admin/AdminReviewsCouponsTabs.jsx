import { useMemo, useState } from 'react';
import { CheckCircle2, MessageSquare, Search, Star, Tag, Trash2, XCircle } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  PaginationBar,
  StatusBadge,
  formatAdminDate,
} from './AdminShared';

const REVIEWS_PAGE_SIZE = 8;

export function AdminReviewsTab({ reviews = [], onModerateReview, onDeleteReview }) {
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [confirmState, setConfirmState] = useState({ open: false, action: null, review: null });
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      const status = r.verificationStatus || (r.isVerified ? 'Verified' : 'Pending');
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (minRating > 0 && Number(r.rating) < minRating) return false;
      if (q) {
        const hay = `${r.authorName || ''} ${r.comment || ''} ${r.destination?.name || ''} ${
          r.package?.title || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, search, minRating, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / REVIEWS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * REVIEWS_PAGE_SIZE, safePage * REVIEWS_PAGE_SIZE);

  const handleConfirm = async () => {
    if (!confirmState.review) return;
    setBusy(true);
    try {
      if (confirmState.action === 'delete') {
        await onDeleteReview(confirmState.review._id);
      } else {
        await onModerateReview(confirmState.review._id, { status: confirmState.action });
      }
      setConfirmState({ open: false, action: null, review: null });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2.5 font-editorial text-3xl font-medium text-ocean-950">
          <MessageSquare className="h-6 w-6 text-gold-600" /> Reviews Moderation ({filtered.length})
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Verify authentic traveler feedback, reject policy-violating reviews, or remove inappropriate content.
        </p>
      </div>

      <div className="grid gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-4 shadow-card sm:grid-cols-12">
        <div className="flex items-center gap-2.5 rounded-2xl bg-sand-100/80 px-4 py-2.5 sm:col-span-6">
          <Search className="h-4 w-4 text-ocean-800" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reviews by author, comment, or destination..."
            aria-label="Search reviews"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter reviews by verification status"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 sm:col-span-3"
        >
          <option value="All">All Verification Statuses</option>
          <option value="Pending">Pending Verification</option>
          <option value="Verified">Verified</option>
          <option value="Rejected">Rejected</option>
        </select>
        <select
          value={minRating}
          onChange={(e) => {
            setMinRating(Number(e.target.value));
            setPage(1);
          }}
          aria-label="Filter reviews by minimum rating"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 sm:col-span-3"
        >
          <option value={0}>All Ratings</option>
          <option value={5}>5 Stars Only</option>
          <option value={4}>4+ Stars</option>
          <option value={3}>3+ Stars</option>
        </select>
      </div>

      {paged.length === 0 ? (
        <EmptyState title="No reviews found" description="Reviews matching your filters appear here." />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {paged.map((rev) => {
              const status = rev.verificationStatus || (rev.isVerified ? 'Verified' : 'Pending');
              return (
                <div
                  key={rev._id}
                  className="flex flex-col justify-between gap-4 rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-ocean-950">{rev.authorName}</p>
                        <span className="inline-flex items-center gap-1 rounded-full bg-gold-400/20 px-2.5 py-0.5 text-xs font-semibold text-ocean-950">
                          <Star className="h-3 w-3 fill-gold-500 text-gold-500" /> {rev.rating}
                        </span>
                      </div>
                      <StatusBadge label={status} />
                    </div>
                    {(rev.destination?.name || rev.package?.title) && (
                      <p className="mt-1 text-xs font-medium text-ocean-700">
                        {rev.destination?.name || rev.package?.title}
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-relaxed text-ink-600">{rev.comment}</p>
                    {rev.createdAt && (
                      <p className="mt-2 text-[11px] text-ink-400">{formatAdminDate(rev.createdAt)}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ink-900/10 pt-3">
                    {status !== 'Verified' && (
                      <button
                        type="button"
                        onClick={() => onModerateReview?.(rev._id, { status: 'Verified' })}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                      </button>
                    )}
                    {status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => setConfirmState({ open: true, action: 'Rejected', review: rev })}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmState({ open: true, action: 'delete', review: rev })}
                      aria-label={`Delete review by ${rev.authorName}`}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={REVIEWS_PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmState.open}
        danger
        loading={busy}
        title={confirmState.action === 'delete' ? 'Delete Review Permanently' : 'Reject Review'}
        description={
          confirmState.action === 'delete'
            ? `Permanently delete the review by "${confirmState.review?.authorName}"? Destination and package rating averages will be recalculated.`
            : `Reject the review by "${confirmState.review?.authorName}"? Rejected reviews are hidden from public traveler pages.`
        }
        confirmLabel={confirmState.action === 'delete' ? 'Delete Review' : 'Reject Review'}
        onConfirm={handleConfirm}
        onClose={() => setConfirmState({ open: false, action: null, review: null })}
      />
    </div>
  );
}

export function AdminCouponsTab({ coupons = [], onCreateCoupon, onToggleCoupon, onDeleteCoupon }) {
  const [confirmCoupon, setConfirmCoupon] = useState(null);
  const [deleting, setDeleting] = useState(false);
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
                    onClick={() => setConfirmCoupon(c)}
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

      <ConfirmDialog
        isOpen={Boolean(confirmCoupon)}
        danger
        loading={deleting}
        title="Delete Promotional Coupon"
        description={`Delete coupon code "${confirmCoupon?.code}"? Travelers will no longer be able to apply this code at checkout.`}
        confirmLabel="Delete Coupon"
        onConfirm={async () => {
          if (!confirmCoupon) return;
          setDeleting(true);
          try {
            await onDeleteCoupon(confirmCoupon._id);
            setConfirmCoupon(null);
          } finally {
            setDeleting(false);
          }
        }}
        onClose={() => setConfirmCoupon(null)}
      />
    </div>
  );
}
