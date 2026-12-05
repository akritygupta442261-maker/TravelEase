import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, Heart, LayoutGrid, List, Search, SlidersHorizontal, Star } from 'lucide-react';
import DestinationCard from '../components/DestinationCard';
import FilterSidebar from '../components/FilterSidebar';
import EditorialImage from '../components/EditorialImage';
import { DESTINATIONS, EXPERIENCE_CATEGORIES } from '../data/catalogData';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { trackUserActivity } from '../services/activityService';
import { formatCurrency } from '../utils/formatters';

const PAGE_SIZE = 6;

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { savedIds, isSaved, toggleWishlist } = useWishlist();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState('featured');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    country: searchParams.get('country') || 'All',
    category: searchParams.get('category') || 'All',
    maxPrice: 300000,
    season: 'All',
    minRating: 0,
    savedOnly: searchParams.get('saved') === 'true',
  });

  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramSaved = searchParams.get('saved') === 'true';
    const paramQ = searchParams.get('q');
    setFilters((prev) => ({
      ...prev,
      category: paramCat || prev.category,
      savedOnly: paramSaved,
    }));
    if (paramQ !== null) setQuery(paramQ);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed && filters.country === 'All' && filters.category === 'All') return undefined;
    const timer = window.setTimeout(() => {
      trackUserActivity({
        type: 'search',
        targetType: 'search',
        targetName: trimmed || filters.country || filters.category,
        metadata: { query: trimmed, country: filters.country, category: filters.category },
        user,
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [query, filters.country, filters.category, user]);

  const countries = useMemo(() => Array.from(new Set(DESTINATIONS.map((d) => d.country))).sort(), []);
  const categories = useMemo(() => EXPERIENCE_CATEGORIES.map((c) => c.title), []);

  const filteredDestinations = useMemo(() => {
    const matches = DESTINATIONS.filter((dest) => {
      if (filters.savedOnly && !savedIds.includes(dest.id)) return false;
      if (filters.country !== 'All' && dest.country !== filters.country) return false;
      if (filters.category !== 'All' && !dest.categories.includes(filters.category)) return false;
      if (dest.startingPrice > filters.maxPrice) return false;
      if (filters.minRating > 0 && dest.rating < filters.minRating) return false;
      if (filters.season !== 'All' && !dest.seasons?.includes(filters.season)) return false;
      if (query.trim()) {
        const needle = query.toLowerCase();
        const hay = `${dest.name} ${dest.country} ${dest.region} ${dest.tagline} ${dest.shortDescription} ${dest.categories.join(' ')}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...matches].sort((a, b) => a.startingPrice - b.startingPrice);
    if (sortBy === 'price-desc') return [...matches].sort((a, b) => b.startingPrice - a.startingPrice);
    if (sortBy === 'rating') return [...matches].sort((a, b) => b.rating - a.rating);
    if (sortBy === 'experiences') return [...matches].sort((a, b) => b.experiencesCount - a.experiencesCount);
    return matches;
  }, [filters, query, sortBy, savedIds]);

  const totalPages = Math.max(1, Math.ceil(filteredDestinations.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedDestinations = filteredDestinations.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleReset = () => {
    setQuery('');
    setSortBy('featured');
    setPage(1);
    setFilters({ country: 'All', category: 'All', maxPrice: 300000, season: 'All', minRating: 0, savedOnly: false });
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container">
        <div className="flex flex-col justify-between gap-6 border-b border-ink-900/10 pb-8 md:flex-row md:items-end">
          <div>
            <span className="te-eyebrow"><span className="h-px w-8 bg-gold-500" />Global Destination Explorer</span>
            <h1 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
              {filters.savedOnly ? 'Saved' : 'Explore'} <span className="italic text-ocean-700">Sanctuaries</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-500">
              Showing {filteredDestinations.length} curated {filteredDestinations.length === 1 ? 'destination' : 'destinations'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-full border border-ink-900/15 bg-ivory-50 px-4 py-2.5 shadow-sm">
              <Search className="h-4 w-4 text-ocean-800" />
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search destination or country..."
                aria-label="Search destinations"
                className="w-48 bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none sm:w-56"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort destinations"
              className="rounded-full border border-ink-900/15 bg-ivory-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="experiences">Most Experiences</option>
            </select>

            <div className="flex items-center rounded-full border border-ink-900/15 bg-ivory-50 p-1">
              <button type="button" onClick={() => setViewMode('grid')} aria-label="Grid view" className={`rounded-full p-2 ${viewMode === 'grid' ? 'bg-ocean-900 text-ivory-50' : 'text-ink-500'}`}>
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setViewMode('list')} aria-label="List view" className={`rounded-full p-2 ${viewMode === 'list' ? 'bg-ocean-900 text-ivory-50' : 'text-ink-500'}`}>
                <List className="h-4 w-4" />
              </button>
            </div>

            <button type="button" onClick={() => setMobileFiltersOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-ocean-900 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 lg:hidden">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <FilterSidebar
              countries={countries}
              categories={categories}
              filters={filters}
              onChange={(f) => { setFilters(f); setPage(1); }}
              onReset={handleReset}
              mobileOpen={mobileFiltersOpen}
              onCloseMobile={() => setMobileFiltersOpen(false)}
            />
          </div>

          <div className="lg:col-span-9">
            {pagedDestinations.length === 0 ? (
              <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-12 text-center shadow-card">
                <h2 className="font-editorial text-3xl text-ocean-950">No destinations match those criteria</h2>
                <button type="button" onClick={handleReset} className="mt-5 rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50">
                  Reset All Filters
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid gap-6 md:grid-cols-2">
                {pagedDestinations.map((dest, idx) => <DestinationCard key={dest.id} destination={dest} index={idx} />)}
              </div>
            ) : (
              <div className="space-y-5">
                {pagedDestinations.map((dest) => {
                  const saved = isSaved(dest.id);
                  return (
                    <article key={dest.id} className="te-card-hover grid overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card sm:grid-cols-12">
                      <div className="relative h-56 sm:col-span-4 sm:h-full">
                        <EditorialImage src={dest.image} alt={dest.name} wrapperClassName="h-full w-full" />
                        <button
                          type="button"
                          onClick={() => {
                            const added = toggleWishlist(dest.id);
                            showToast({ type: added ? 'success' : 'info', title: added ? `Saved ${dest.name}` : `Removed ${dest.name}` });
                          }}
                          aria-label="Toggle wishlist"
                          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-ocean-950/65 text-white backdrop-blur-md"
                        >
                          <Heart className={`h-4 w-4 ${saved ? 'fill-gold-400 text-gold-400' : ''}`} />
                        </button>
                      </div>
                      <div className="flex flex-col justify-between p-6 sm:col-span-8">
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold uppercase tracking-[0.2em] text-gold-600">{dest.country} · {dest.bestSeason}</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-ocean-950"><Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" /> {dest.rating}</span>
                          </div>
                          <h3 className="mt-1 font-editorial text-3xl font-semibold text-ocean-950">{dest.name}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-ink-500">{dest.shortDescription}</p>
                        </div>
                        <div className="mt-5 flex items-center justify-between border-t border-ink-900/10 pt-4">
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-400">From</span>
                            <p className="font-editorial text-2xl font-semibold text-ocean-950">{formatCurrency(dest.startingPrice)}</p>
                          </div>
                          <Link to={`/destinations/${dest.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-ocean-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-ivory-50">
                            Explore <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button type="button" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-900/15 bg-ivory-50 text-ocean-950 disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={idx + 1}
                    type="button"
                    onClick={() => setPage(idx + 1)}
                    className={`h-10 w-10 rounded-full text-xs font-semibold ${safePage === idx + 1 ? 'bg-ocean-900 text-ivory-50' : 'border border-ink-900/15 bg-ivory-50 text-ink-700'}`}
                  >
                    {idx + 1}
                  </button>
                ))}
                <button type="button" disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-900/15 bg-ivory-50 text-ocean-950 disabled:opacity-40">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
