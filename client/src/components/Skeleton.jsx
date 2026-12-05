export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-gradient-to-r from-sand-200 via-ivory-200 to-sand-100 ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-ink-900/5 bg-ivory-50 p-4 shadow-card">
      <Skeleton className="h-64 w-full rounded-2xl" />
      <div className="mt-4 space-y-3 px-1">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  );
}
