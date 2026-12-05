import { RotateCcw, Star, X } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const SEASONS = ['All', 'Spring', 'Summer', 'Autumn', 'Winter'];
const RATINGS = [
  { label: 'Any Rating', value: 0 },
  { label: '4.8+ Stars', value: 4.8 },
  { label: '4.9+ Stars', value: 4.9 },
];

export default function FilterSidebar({
  countries,
  categories,
  filters,
  onChange,
  onReset,
  mobileOpen,
  onCloseMobile,
}) {
  const update = (key, value) => onChange({ ...filters, [key]: value });

  const content = (
    <div className="space-y-7">
      <div className="flex items-center justify-between border-b border-ink-900/10 pb-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-600">Refine Atlas</p>
          <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Filters</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ocean-900 transition hover:bg-sand-100"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div>
        <label htmlFor="filter-country" className="block text-xs font-semibold uppercase tracking-[0.18em] text-ink-700">
          Country
        </label>
        <select
          id="filter-country"
          value={filters.country}
          onChange={(e) => update('country', e.target.value)}
          className="mt-2.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-3.5 py-2.5 text-sm text-ink-900 focus:border-ocean-800 focus:outline-none"
        >
          <option value="All">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-700">Travel Style</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => update('category', cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                filters.category === cat ? 'bg-ocean-900 text-ivory-50' : 'bg-sand-100 text-ink-700 hover:bg-sand-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="filter-budget" className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-700">
            Max Budget
          </label>
          <span className="font-editorial text-lg font-semibold text-ocean-950">{formatCurrency(filters.maxPrice)}</span>
        </div>
        <input
          id="filter-budget"
          type="range"
          min={45000}
          max={300000}
          step={5000}
          value={filters.maxPrice}
          onChange={(e) => update('maxPrice', Number(e.target.value))}
          className="mt-3 w-full accent-ocean-900"
        />
        <div className="mt-1 flex justify-between text-[11px] text-ink-400">
          <span>₹45,000</span>
          <span>₹3,00,000+</span>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-700">Preferred Season</p>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {SEASONS.map((season) => (
            <button
              key={season}
              type="button"
              onClick={() => update('season', season)}
              className={`rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                filters.season === season ? 'bg-ocean-900 text-ivory-50' : 'bg-sand-100 text-ink-700 hover:bg-sand-200'
              }`}
            >
              {season}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-700">Minimum Rating</p>
        <div className="mt-2.5 space-y-2">
          {RATINGS.map((r) => {
            const active = filters.minRating === r.value;
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => update('minRating', r.value)}
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-medium transition ${
                  active ? 'border-ocean-900 bg-ocean-900 text-ivory-50' : 'border-ink-900/10 bg-ivory-100 text-ink-700 hover:bg-sand-100'
                }`}
              >
                <span>{r.label}</span>
                {r.value > 0 && <Star className={`h-3.5 w-3.5 ${active ? 'fill-gold-300 text-gold-300' : 'fill-gold-500 text-gold-500'}`} />}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-ink-900/10 bg-sand-100/70 px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-[0.15em] text-ocean-950">Saved Wishlist Only</span>
        <input
          type="checkbox"
          checked={filters.savedOnly}
          onChange={(e) => update('savedOnly', e.target.checked)}
          className="h-4 w-4 accent-ocean-900"
        />
      </label>
    </div>
  );

  return (
    <>
      <aside className="hidden rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card lg:sticky lg:top-24 lg:block">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div onClick={onCloseMobile} className="fixed inset-0 bg-ocean-950/70 backdrop-blur-sm" />
          <div className="relative z-10 h-full w-full max-w-xs overflow-y-auto bg-ivory-50 p-6 shadow-2xl">
            <button type="button" onClick={onCloseMobile} aria-label="Close filters" className="mb-4 ml-auto flex h-9 w-9 items-center justify-center rounded-full border border-ink-900/10 text-ink-700">
              <X className="h-4 w-4" />
            </button>
            {content}
          </div>
        </div>
      )}
    </>
  );
}
