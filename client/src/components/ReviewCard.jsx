import { Edit3, ShieldCheck, Star, Trash2 } from 'lucide-react';
import EditorialImage from './EditorialImage';

export default function ReviewCard({ review, canModify = false, onEdit, onDelete }) {
  const filledStars = Math.round(review.rating || 5);
  const displayAuthor = review.authorName || review.author || 'Traveler';
  const displayDate =
    review.date ||
    (review.createdAt
      ? new Date(review.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Recent Stay');

  return (
    <article className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ocean-900 font-editorial text-lg font-semibold text-gold-300">
            {displayAuthor.charAt(0)}
          </span>
          <div>
            <p className="text-sm font-semibold text-ocean-950">{displayAuthor}</p>
            <p className="text-xs text-ink-400">{displayDate} · {review.tripType || 'Verified Journey'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {review.isVerified !== false && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-1 text-[11px] font-medium text-ocean-900">
              <ShieldCheck className="h-3.5 w-3.5 text-ocean-700" />
              Verified
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-950">
            <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
            {review.rating}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-0.5" aria-label={`Rated ${filledStars} out of 5`}>
        {Array.from({ length: 5 }).map((_, idx) => (
          <Star key={idx} className={`h-3.5 w-3.5 ${idx < filledStars ? 'fill-gold-500 text-gold-500' : 'text-sand-300'}`} />
        ))}
      </div>

      {review.title && <h4 className="mt-2.5 font-editorial text-xl font-semibold text-ocean-950">{review.title}</h4>}
      <p className="mt-2 text-sm leading-relaxed text-ink-700">{review.comment}</p>

      {review.photos?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {review.photos.map((url, idx) => (
            <EditorialImage key={`${url}-${idx}`} src={url} alt="Traveler memory" wrapperClassName="h-16 w-20 rounded-xl border border-ink-900/10" />
          ))}
        </div>
      )}

      {canModify && (
        <div className="mt-4 flex items-center gap-2 border-t border-ink-900/10 pt-3">
          {onEdit && (
            <button type="button" onClick={() => onEdit(review)} className="inline-flex items-center gap-1 rounded-full border border-ink-900/15 px-3 py-1 text-[11px] font-semibold text-ocean-900 hover:bg-sand-100">
              <Edit3 className="h-3 w-3" /> Edit
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={() => onDelete(review)} className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50">
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          )}
        </div>
      )}
    </article>
  );
}
