import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import PackageCard from '../components/PackageCard';
import { PACKAGES } from '../data/catalogData';
import { fetchPackages } from '../services/catalogService';
import { formatCurrency } from '../utils/formatters';

const PAGE_SIZE = 5;

export default function PackagesPage() {
  const [packagesList, setPackagesList] = useState(PACKAGES);
  const [query, setQuery] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('All');
  const [durationFilter, setDurationFilter] = useState('All');
  const [maxPrice, setMaxPrice] = useState(400000);
  const [sortBy, setSortBy] = useState('featured');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let mounted = true;
    fetchPackages({ limit: 100 }).then(({ items }) => {
      if (mounted && Array.isArray(items) && items.length > 0) {
        setPackagesList(items.filter((p) => p.isAvailable !== false));
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const getDestLabel = (pkg) =>
    pkg.destinationName ||
    (typeof pkg.destination === 'object'
      ? `${pkg.destination?.name || ''}${pkg.destination?.country ? `, ${pkg.destination.country}` : ''}`
      : pkg.destination) ||
    '';

  const destinationsList = useMemo(
    () => Array.from(new Set(packagesList.map((p) => getDestLabel(p)).filter(Boolean))).sort(),
    [packagesList]
  );

  const filteredPackages = useMemo(() => {
    const matches = packagesList.filter((pkg) => {
      const destLabel = getDestLabel(pkg);
      if (destinationFilter !== 'All' && destLabel !== destinationFilter) return false;
      if (pkg.price > maxPrice) return false;
      if (durationFilter === 'short' && pkg.durationDays > 5) return false;
      if (durationFilter === 'medium' && (pkg.durationDays < 6 || pkg.durationDays > 7)) return false;
      if (durationFilter === 'long' && pkg.durationDays < 8) return false;
      if (query.trim()) {
        const needle = query.toLowerCase();
        const hay = `${pkg.title} ${destLabel} ${pkg.category} ${pkg.description}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...matches].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...matches].sort((a, b) => b.price - a.price);
    if (sortBy === 'duration') return [...matches].sort((a, b) => a.durationDays - b.durationDays);
    if (sortBy === 'rating') return [...matches].sort((a, b) => b.rating - a.rating);
    return matches;
  }, [packagesList, query, destinationFilter, durationFilter, maxPrice, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedPackages = filteredPackages.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetAll = () => {
    setQuery('');
    setDestinationFilter('All');
    setDurationFilter('All');
    setMaxPrice(400000);
    setSortBy('featured');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container">
        <span className="te-eyebrow"><span className="h-px w-8 bg-gold-500" />Signature Itineraries</span>
        <h1 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
          Curated Travel <span className="italic text-ocean-700">Packages</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-500 sm:text-base">
          Browse {filteredPackages.length} complete multi-day journeys with transparent INR pricing.
        </p>

        <div className="mt-8 grid gap-4 rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card lg:grid-cols-12 lg:items-center">
          <div className="flex items-center gap-3 rounded-2xl bg-sand-100/80 px-4 py-2.5 lg:col-span-4">
            <Search className="h-4 w-4 text-ocean-800" />
            <input type="text" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search packages or style..." className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none" />
          </div>

          <select value={destinationFilter} onChange={(e) => { setDestinationFilter(e.target.value); setPage(1); }} className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-medium text-ocean-950 focus:outline-none lg:col-span-2">
            <option value="All">All Destinations</option>
            {destinationsList.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>

          <select value={durationFilter} onChange={(e) => { setDurationFilter(e.target.value); setPage(1); }} className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-medium text-ocean-950 focus:outline-none lg:col-span-2">
            <option value="All">Any Duration</option>
            <option value="short">Up to 5 Days</option>
            <option value="medium">6 – 7 Days</option>
            <option value="long">8+ Days</option>
          </select>

          <div className="px-1 lg:col-span-2">
            <div className="flex justify-between text-[11px] font-semibold text-ocean-950">
              <span>Max Budget</span>
              <span>{formatCurrency(maxPrice)}</span>
            </div>
            <input type="range" min={60000} max={400000} step={10000} value={maxPrice} onChange={(e) => { setMaxPrice(Number(e.target.value)); setPage(1); }} className="mt-1 w-full accent-ocean-900" />
          </div>

          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="rounded-2xl border border-ink-900/10 bg-ocean-900 px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 focus:outline-none lg:col-span-2">
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="duration">Shortest First</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {pagedPackages.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-ink-900/10 bg-ivory-50 p-12 text-center shadow-card">
            <h2 className="font-editorial text-3xl text-ocean-950">No packages found</h2>
            <button type="button" onClick={resetAll} className="mt-5 rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50">Reset Filters</button>
          </div>
        ) : (
          <div className="mt-10 space-y-7">
            {pagedPackages.map((pkg, idx) => <PackageCard key={pkg._id || pkg.id || pkg.slug} pkg={pkg} index={idx} />)}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            <button type="button" disabled={safePage === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-900/15 bg-ivory-50 text-ocean-950 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button key={idx + 1} type="button" onClick={() => setPage(idx + 1)} className={`h-10 w-10 rounded-full text-xs font-semibold ${safePage === idx + 1 ? 'bg-ocean-900 text-ivory-50' : 'border border-ink-900/15 bg-ivory-50 text-ink-700'}`}>{idx + 1}</button>
            ))}
            <button type="button" disabled={safePage === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-900/15 bg-ivory-50 text-ocean-950 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
