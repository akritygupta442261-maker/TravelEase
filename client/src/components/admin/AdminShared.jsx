import { AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import Modal from '../Modal';
import { formatCurrency } from '../../utils/formatters';

const BADGE_STYLES = {
  Confirmed: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Completed: 'bg-ocean-700/15 text-ocean-800 border-ocean-600/30 dark:bg-teal-500/15 dark:text-teal-300',
  Paid: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Active: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Available: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Verified: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Processed: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300',
  Resolved: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Pending: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  PENDING_PAYMENT: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  Open: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  'In Progress': 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300',
  'Refund Due': 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  'Refund Required': 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  Paused: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  Unavailable: 'bg-slate-500/15 text-slate-700 border-slate-500/30 dark:text-slate-300',
  'Sold Out': 'bg-slate-500/15 text-slate-700 border-slate-500/30 dark:text-slate-300',
  Cancelled: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  Rejected: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  Failed: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  FAILED: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  Suspended: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  Blocked: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  SUCCESS: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  PENDING: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  REFUNDED: 'bg-slate-500/15 text-slate-700 border-slate-500/30 dark:text-slate-300',
  DEMO: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  LIVE: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Refunded: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300',
  None: 'bg-ink-900/5 text-ink-500 border-ink-900/10 dark:bg-white/5 dark:text-ivory-200/70',
  admin: 'bg-gold-400/25 text-ocean-950 border-gold-500/40 dark:text-gold-300',
  Admin: 'bg-gold-400/25 text-ocean-950 border-gold-500/40 dark:text-gold-300',
  user: 'bg-ocean-900/10 text-ocean-900 border-ocean-900/20 dark:bg-white/10 dark:text-ivory-100',
  Customer: 'bg-ocean-900/10 text-ocean-900 border-ocean-900/20 dark:bg-white/10 dark:text-ivory-100',
};

export function StatusBadge({ label }) {
  const tone = BADGE_STYLES[label] || 'bg-sand-100 text-ocean-900 border-ink-900/10';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${tone}`}>
      {label}
    </span>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = 'gold', changePct = null }) {
  const hasChange = typeof changePct === 'number' && Number.isFinite(changePct);
  const positive = hasChange && changePct >= 0;

  return (
    <div className="group rounded-3xl border border-gold-400/20 bg-ocean-900/75 p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-gold-400/50 hover:shadow-editorial">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory-200/70">{label}</p>
        {Icon && (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition ${
              accent === 'teal'
                ? 'bg-teal-500/15 text-teal-300 group-hover:bg-teal-500/25'
                : 'bg-gold-400/20 text-gold-300 group-hover:bg-gold-400/30'
            }`}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-3 font-editorial text-3xl font-semibold text-white">{value}</p>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        {hint && <p className="text-xs text-ivory-200/65">{hint}</p>}
        {hasChange && (
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              positive
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-rose-500/20 text-rose-300'
            }`}
          >
            {positive ? '+' : ''}
            {changePct}% vs prev
          </span>
        )}
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-3xl border border-white/10 bg-ocean-900/60 p-5">
      <div className="flex items-center justify-between">
        <div className="h-3 w-24 rounded-full bg-white/15" />
        <div className="h-9 w-9 rounded-2xl bg-white/15" />
      </div>
      <div className="mt-4 h-8 w-32 rounded-xl bg-white/15" />
      <div className="mt-2 h-3 w-40 rounded-full bg-white/10" />
    </div>
  );
}

export function EmptyState({ title, description }) {
  return (
    <div className="rounded-3xl border border-dashed border-ink-900/15 bg-ivory-50 p-10 text-center dark:border-white/15 dark:bg-ocean-900/40">
      <p className="font-editorial text-2xl font-medium text-ocean-950">{title}</p>
      {description && <p className="mt-1.5 text-sm text-ink-500">{description}</p>}
    </div>
  );
}

export function formatAdminDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatAdminDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function PaginationBar({ page, totalPages, totalItems, pageSize, onPageChange }) {
  if (totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-900/10 bg-ivory-50 px-4 py-3 text-xs text-ink-600">
      <span>
        Showing <strong>{start}</strong>–<strong>{end}</strong> of <strong>{totalItems}</strong>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-full border border-ink-900/15 px-3 py-1.5 font-semibold text-ocean-900 transition hover:bg-sand-100 disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </button>
        <span className="font-semibold text-ocean-950">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-full border border-ink-900/15 px-3 py-1.5 font-semibold text-ocean-900 transition hover:bg-sand-100 disabled:opacity-40"
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  isOpen,
  title = 'Confirm Action',
  description = 'Please confirm you want to proceed.',
  confirmLabel = 'Confirm',
  danger = true,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} subtitle="Verification Required" title={title}>
      <div className="space-y-5 text-sm text-ink-700">
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            danger ? 'border-red-300/60 bg-red-50/70 text-red-900' : 'border-gold-400/40 bg-sand-100 text-ocean-950'
          }`}
        >
          <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${danger ? 'text-red-700' : 'text-gold-600'}`} />
          <p className="text-xs leading-relaxed">{description}</p>
        </div>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-full border border-ink-900/15 px-5 py-2 text-xs font-semibold text-ink-700 hover:bg-sand-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-wider text-white transition disabled:opacity-60 ${
              danger ? 'bg-red-700 hover:bg-red-800' : 'bg-ocean-900 hover:bg-ocean-800'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export { formatCurrency };
