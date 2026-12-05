import { formatCurrency } from '../../utils/formatters';

const BADGE_STYLES = {
  Confirmed: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Completed: 'bg-ocean-700/15 text-ocean-800 border-ocean-600/30 dark:bg-teal-500/15 dark:text-teal-300',
  Paid: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Active: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Available: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Pending: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  'Refund Due': 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  Paused: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  Unavailable: 'bg-slate-500/15 text-slate-700 border-slate-500/30 dark:text-slate-300',
  Cancelled: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  Failed: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  Suspended: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
  Refunded: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300',
  None: 'bg-ink-900/5 text-ink-500 border-ink-900/10 dark:bg-white/5 dark:text-ivory-200/70',
  admin: 'bg-gold-400/25 text-ocean-950 border-gold-500/40 dark:text-gold-300',
  user: 'bg-ocean-900/10 text-ocean-900 border-ocean-900/20 dark:bg-white/10 dark:text-ivory-100',
};

export function StatusBadge({ label }) {
  const tone = BADGE_STYLES[label] || 'bg-sand-100 text-ocean-900 border-ink-900/10';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${tone}`}>
      {label}
    </span>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = 'gold' }) {
  return (
    <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card transition hover:border-gold-400/45 dark:border-white/10 dark:bg-ocean-900/65">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-400">{label}</p>
        {Icon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
              accent === 'teal'
                ? 'bg-ocean-700/15 text-ocean-700 dark:bg-teal-500/15 dark:text-teal-300'
                : 'bg-gold-400/20 text-gold-600 dark:text-gold-300'
            }`}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-3 font-editorial text-3xl font-semibold text-ocean-950">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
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

export { formatCurrency };
