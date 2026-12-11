import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Edit3, Eye, EyeOff, Plus, Search, Star, Trash2 } from 'lucide-react';
import Modal from '../Modal';
import { ConfirmDialog, EmptyState, PaginationBar, StatusBadge, formatCurrency } from './AdminShared';

const PAGE_SIZE = 6;

const CATEGORIES = [
  'Adventure',
  'Beach Escape',
  'Cultural Journey',
  'Luxury Retreat',
  'Mountain Escape',
  'Romantic Getaway',
];

const EMPTY_PKG = {
  title: '',
  destination: '',
  durationDays: 5,
  duration: '5 Days / 4 Nights',
  price: 125000,
  maxTravelers: 6,
  badge: 'Curated Edition',
  category: 'Luxury Retreat',
  image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=85',
  description: '',
  hotelDetails: '5-Star Heritage Sanctuary & Private Suite',
  transportation: 'Private Chauffeur Transfers & Lounge Access',
  meals: 'Daily Gourmet Breakfast & Curated Welcome Dinner',
  cancellationPolicy: 'Free cancellation up to 7 days before departure.',
  inclusionsText: 'Private Airport Transfers\nDaily Gourmet Breakfast\n24/7 Concierge Desk',
  exclusionsText: 'International Airfare\nTravel Insurance & Personal Expenses',
  activitiesText: 'Private Sunset Guided Tour\nCultural Immersion Workshop',
  availableDatesText: '2027-03-15\n2027-04-20\n2027-05-18',
  isTrending: false,
  isAvailable: true,
};

function parseList(text) {
  return String(text || '')
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function AdminPackagesTab({
  packages = [],
  destinations = [],
  onSave,
  onToggleActive,
  onToggleFeatured,
  onDelete,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [dateDraft, setDateDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [modal, setModal] = useState({ open: false, editId: null, form: EMPTY_PKG });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (categoryFilter !== 'All' && pkg.category !== categoryFilter) return false;
      const available = pkg.isAvailable !== false;
      if (statusFilter === 'active' && !available) return false;
      if (statusFilter === 'inactive' && available) return false;
      if (statusFilter === 'featured' && !pkg.isTrending) return false;
      if (!q) return true;
      return `${pkg.title} ${pkg.destinationName || pkg.destination || ''} ${pkg.category || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [packages, search, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openCreate = () => {
    const defaultDestId = destinations[0]?._id || destinations[0]?.id || '';
    setDateDraft('');
    setModal({
      open: true,
      editId: null,
      form: { ...EMPTY_PKG, destination: defaultDestId },
    });
  };

  const openEdit = (pkg) => {
    const destId =
      typeof pkg.destination === 'object'
        ? pkg.destination?._id || pkg.destination?.id || ''
        : pkg.destination || destinations.find((d) => d.slug === pkg.destinationSlug)?._id || '';

    setDateDraft('');
    setModal({
      open: true,
      editId: pkg._id || pkg.id,
      form: {
        ...EMPTY_PKG,
        ...pkg,
        destination: destId || destinations[0]?._id || '',
        inclusionsText: (pkg.includedServices || []).join('\n'),
        exclusionsText: (pkg.excludedServices || []).join('\n'),
        activitiesText: (pkg.activities || []).join('\n'),
        availableDatesText: (pkg.availableDates || []).join('\n'),
        isTrending: Boolean(pkg.isTrending),
        isAvailable: pkg.isAvailable !== false,
      },
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const {
      form: { inclusionsText, exclusionsText, activitiesText, availableDatesText, ...rest },
    } = modal;

    const includedServices = parseList(inclusionsText);
    const excludedServices = parseList(exclusionsText);
    const activities = parseList(activitiesText);
    const availableDates = Array.from(new Set(parseList(availableDatesText))).sort();
    const durationDays = Number(rest.durationDays) || 1;

    const payload = {
      title: rest.title.trim(),
      destination: rest.destination,
      durationDays,
      duration:
        rest.duration.trim() ||
        `${durationDays} Days / ${Math.max(1, durationDays - 1)} Nights`,
      price: Number(rest.price),
      maxTravelers: Number(rest.maxTravelers) || 6,
      badge: rest.badge.trim() || 'Curated Edition',
      category: rest.category || 'Luxury Retreat',
      image: rest.image.trim(),
      description: rest.description.trim(),
      hotelDetails: rest.hotelDetails.trim(),
      transportation: rest.transportation.trim(),
      meals: rest.meals.trim(),
      cancellationPolicy: rest.cancellationPolicy.trim(),
      includedServices,
      excludedServices,
      activities,
      availableDates,
      isTrending: Boolean(rest.isTrending),
      isAvailable: rest.isAvailable !== false,
    };

    const ok = await onSave(payload, modal.editId);
    if (ok !== false) {
      setModal({ open: false, editId: null, form: EMPTY_PKG });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search packages, destinations..."
              className="w-full rounded-full border border-ink-900/15 bg-ivory-50 py-2.5 pl-10 pr-4 text-xs text-ink-900 focus:border-ocean-800 focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter packages by category"
            className="rounded-full border border-ink-900/15 bg-ivory-50 px-3.5 py-2.5 text-xs font-medium text-ink-800 focus:border-ocean-800 focus:outline-none"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter packages by status"
            className="rounded-full border border-ink-900/15 bg-ivory-50 px-3.5 py-2.5 text-xs font-medium text-ink-800 focus:border-ocean-800 focus:outline-none"
          >
            <option value="all">All Availability</option>
            <option value="active">Available Only</option>
            <option value="inactive">Sold Out / Unavailable</option>
            <option value="featured">Featured Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-ocean-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ivory-50 transition hover:bg-ocean-800"
        >
          <Plus className="h-4 w-4" />
          Add New Package
        </button>
      </div>

      {paged.length === 0 ? (
        <EmptyState
          title="No packages found"
          description="Create a curated travel package or adjust your search and filter criteria."
        />
      ) : (
        <div className="space-y-4">
        <div className="grid gap-5 md:grid-cols-2">
          {paged.map((pkg) => {
            const isActive = pkg.isAvailable !== false;
            const destLabel =
              pkg.destinationName ||
              (typeof pkg.destination === 'object'
                ? `${pkg.destination?.name}, ${pkg.destination?.country}`
                : pkg.destination) ||
              'Curated Destination';

            return (
              <div
                key={pkg._id || pkg.id}
                className={`flex flex-col overflow-hidden rounded-3xl border bg-ivory-50 shadow-card transition ${
                  isActive ? 'border-ink-900/10' : 'border-amber-300/60 opacity-90'
                }`}
              >
                <div className="relative h-48 overflow-hidden bg-sand-100">
                  <img
                    src={pkg.image}
                    alt={pkg.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <StatusBadge label={isActive ? 'Available' : 'Sold Out'} />
                    {pkg.isTrending && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold-400 px-2.5 py-0.5 text-[10px] font-bold uppercase text-ocean-950">
                        <Star className="h-2.5 w-2.5 fill-ocean-950" /> Featured
                      </span>
                    )}
                  </div>
                  <span className="absolute right-3 top-3 rounded-full bg-ocean-950/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-300">
                    {pkg.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-700">
                          {destLabel}
                        </p>
                        <h3 className="mt-1 font-editorial text-2xl font-semibold text-ocean-950">
                          {pkg.title}
                        </h3>
                      </div>
                      <p className="font-editorial text-xl font-semibold text-ocean-950">
                        {formatCurrency(pkg.price)}
                      </p>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-600">
                      {pkg.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-ink-600">
                      <span className="rounded-full bg-sand-100 px-2.5 py-1 font-medium text-ocean-900">
                        {pkg.duration}
                      </span>
                      <span className="rounded-full bg-sand-100 px-2.5 py-1 font-medium text-ocean-900">
                        Max {pkg.maxTravelers || 6} guests
                      </span>
                      <span className="rounded-full bg-gold-400/20 px-2.5 py-1 font-semibold text-ocean-950">
                        {pkg.bookingsCount ?? 0} bookings
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-1 font-medium text-ocean-900">
                        <CalendarDays className="h-3 w-3 text-gold-600" />
                        {(pkg.availableDates || []).length} travel dates
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-ink-900/10 pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleActive(pkg)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {isActive ? 'Mark Sold Out' : 'Mark Available'}
                      </button>
                      {onToggleFeatured && (
                        <button
                          type="button"
                          onClick={() => onToggleFeatured(pkg)}
                          className="rounded-xl border border-ink-900/15 px-2.5 py-1.5 text-xs font-semibold text-ocean-900 hover:bg-sand-100"
                        >
                          {pkg.isTrending ? 'Unfeature' : 'Feature'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(pkg)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-ink-900/15 px-3 py-1.5 text-xs font-medium text-ocean-900 transition hover:bg-ocean-900 hover:text-ivory-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(pkg)}
                        aria-label={`Delete ${pkg.title}`}
                        className="rounded-xl border border-red-200 px-3 py-1.5 text-xs text-red-700 transition hover:bg-red-700 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
        </div>
      )}

      <Modal
        isOpen={modal.open}
        onClose={() => setModal({ open: false, editId: null, form: EMPTY_PKG })}
        subtitle="Package Catalog Management"
        title={modal.editId ? 'Edit Travel Package' : 'Add New Travel Package'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Package Title</label>
              <input
                type="text"
                required
                minLength={3}
                value={modal.form.title}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, title: e.target.value } })}
                placeholder="Caldera Cliffside Odyssey"
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Associated Destination</label>
              <select
                required
                value={modal.form.destination}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, destination: e.target.value } })
                }
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              >
                <option value="">Select destination...</option>
                {destinations.map((dest) => (
                  <option key={dest._id || dest.id} value={dest._id || dest.id}>
                    {dest.name}, {dest.country}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Category</label>
              <select
                value={modal.form.category}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, category: e.target.value } })}
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Price (INR)</label>
              <input
                type="number"
                required
                min={1000}
                value={modal.form.price}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, price: e.target.value } })}
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Duration (Days)</label>
              <input
                type="number"
                required
                min={1}
                max={60}
                value={modal.form.durationDays}
                onChange={(e) => {
                  const days = Number(e.target.value) || 1;
                  setModal({
                    ...modal,
                    form: {
                      ...modal.form,
                      durationDays: e.target.value,
                      duration: `${days} Days / ${Math.max(1, days - 1)} Nights`,
                    },
                  });
                }}
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Duration Label</label>
              <input
                type="text"
                required
                minLength={3}
                value={modal.form.duration}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, duration: e.target.value } })}
                placeholder="5 Days / 4 Nights"
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Max Travelers</label>
              <input
                type="number"
                required
                min={1}
                max={50}
                value={modal.form.maxTravelers}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, maxTravelers: e.target.value } })
                }
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Badge</label>
              <input
                type="text"
                value={modal.form.badge}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, badge: e.target.value } })}
                placeholder="Curated Edition"
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ocean-900">Package Cover Image URL</label>
            <input
              type="url"
              required
              value={modal.form.image}
              onChange={(e) => setModal({ ...modal, form: { ...modal.form, image: e.target.value } })}
              placeholder="https://images.unsplash.com/..."
              className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
            />
            {modal.form.image && /^https?:\/\//i.test(modal.form.image) && (
              <div className="mt-2 h-24 overflow-hidden rounded-xl border border-ink-900/10">
                <img src={modal.form.image} alt="Package preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ocean-900">Description</label>
            <textarea
              rows={2}
              required
              minLength={10}
              value={modal.form.description}
              onChange={(e) => setModal({ ...modal, form: { ...modal.form, description: e.target.value } })}
              placeholder="Private villa escape with curated excursions and luxury hospitality..."
              className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Accommodation</label>
              <input
                type="text"
                required
                minLength={5}
                value={modal.form.hotelDetails}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, hotelDetails: e.target.value } })
                }
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Transportation</label>
              <input
                type="text"
                required
                minLength={5}
                value={modal.form.transportation}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, transportation: e.target.value } })
                }
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">Meals</label>
              <input
                type="text"
                required
                minLength={3}
                value={modal.form.meals}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, meals: e.target.value } })}
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ocean-900">Cancellation Policy</label>
            <input
              type="text"
              required
              minLength={5}
              value={modal.form.cancellationPolicy}
              onChange={(e) =>
                setModal({ ...modal, form: { ...modal.form, cancellationPolicy: e.target.value } })
              }
              className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-sm focus:border-ocean-800 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">
                Inclusions (one per line)
              </label>
              <textarea
                rows={3}
                value={modal.form.inclusionsText}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, inclusionsText: e.target.value } })
                }
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-xs focus:border-ocean-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ocean-900">
                Exclusions (one per line)
              </label>
              <textarea
                rows={3}
                value={modal.form.exclusionsText}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, exclusionsText: e.target.value } })
                }
                className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-xs focus:border-ocean-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ocean-900">
              Signature Activities (one per line)
            </label>
            <textarea
              rows={2}
              value={modal.form.activitiesText}
              onChange={(e) =>
                setModal({ ...modal, form: { ...modal.form, activitiesText: e.target.value } })
              }
              className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 text-xs focus:border-ocean-800 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-ocean-900">
                Available Travel Dates (YYYY-MM-DD, one per line)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateDraft}
                  onChange={(e) => setDateDraft(e.target.value)}
                  className="rounded-lg border border-ink-900/15 bg-ivory-50 px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!dateDraft) return;
                    const existing = parseList(modal.form.availableDatesText);
                    if (!existing.includes(dateDraft)) {
                      setModal({
                        ...modal,
                        form: {
                          ...modal.form,
                          availableDatesText: [...existing, dateDraft].sort().join('\n'),
                        },
                      });
                    }
                    setDateDraft('');
                  }}
                  className="rounded-lg bg-ocean-900 px-2.5 py-1 text-[11px] font-semibold text-ivory-50"
                >
                  + Add Date
                </button>
              </div>
            </div>
            <textarea
              rows={2}
              value={modal.form.availableDatesText}
              onChange={(e) =>
                setModal({ ...modal, form: { ...modal.form, availableDatesText: e.target.value } })
              }
              placeholder="2027-03-15"
              className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-2 font-mono text-xs focus:border-ocean-800 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-800">
              <input
                type="checkbox"
                checked={modal.form.isAvailable !== false}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, isAvailable: e.target.checked } })
                }
                className="h-4 w-4 rounded accent-ocean-900"
              />
              Package Active (Visible to Travelers)
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-800">
              <input
                type="checkbox"
                checked={Boolean(modal.form.isTrending)}
                onChange={(e) =>
                  setModal({ ...modal, form: { ...modal.form, isTrending: e.target.checked } })
                }
                className="h-4 w-4 rounded accent-ocean-900"
              />
              Feature as Trending Package
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModal({ open: false, editId: null, form: EMPTY_PKG })}
              className="rounded-full border border-ink-900/15 px-5 py-2.5 text-xs font-semibold text-ink-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ivory-50 hover:bg-ocean-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {modal.editId ? 'Save Changes' : 'Create Package'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        danger
        loading={deleting}
        title="Delete Travel Package"
        description={`Are you sure you want to delete "${confirmDelete?.title}"? Existing bookings referencing this package remain preserved in MongoDB.`}
        confirmLabel="Delete Package"
        onConfirm={async () => {
          if (!confirmDelete) return;
          setDeleting(true);
          try {
            await onDelete(confirmDelete._id || confirmDelete.id, confirmDelete.title);
            setConfirmDelete(null);
          } finally {
            setDeleting(false);
          }
        }}
        onClose={() => setConfirmDelete(null)}
      />
    </div>
  );
}
