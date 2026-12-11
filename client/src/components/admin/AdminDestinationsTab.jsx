import { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Star, Trash2 } from 'lucide-react';
import Modal from '../Modal';
import { ConfirmDialog, EmptyState, formatCurrency } from './AdminShared';

const CATEGORIES = [
  'Adventure',
  'Beach Escape',
  'Cultural Journey',
  'Luxury Retreat',
  'Mountain Escape',
  'Romantic Getaway',
];

const EMPTY_DEST = {
  name: '',
  country: '',
  region: 'Europe',
  tagline: '',
  shortDescription: '',
  startingPrice: 95000,
  bestSeason: 'May – Sep',
  climate: '22°C · Temperate',
  experiencesCount: 12,
  categories: ['Luxury Retreat'],
  highlight: '',
  image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=85',
  galleryText: '',
  lat: 0,
  lng: 0,
  isFeatured: false,
};

export default function AdminDestinationsTab({ destinations = [], onSave, onDelete }) {
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [modal, setModal] = useState({ open: false, editId: null, form: EMPTY_DEST });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return destinations;
    return destinations.filter((d) =>
      `${d.name} ${d.country} ${d.region} ${d.tagline || ''}`.toLowerCase().includes(q)
    );
  }, [destinations, search]);

  const openCreate = () => setModal({ open: true, editId: null, form: EMPTY_DEST });

  const openEdit = (dest) => {
    setModal({
      open: true,
      editId: dest._id,
      form: {
        ...EMPTY_DEST,
        ...dest,
        galleryText: (dest.gallery || []).join('\n'),
        lat: dest.coordinates?.lat ?? 0,
        lng: dest.coordinates?.lng ?? 0,
      },
    });
  };

  const toggleCategory = (cat) => {
    setModal((prev) => {
      const current = prev.form.categories || [];
      const exists = current.includes(cat);
      if (exists && current.length === 1) return prev;
      const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
      return { ...prev, form: { ...prev.form, categories: next } };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { galleryText, lat, lng, ...rest } = modal.form;
    const gallery = galleryText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//i.test(s));

    const payload = {
      name: rest.name.trim(),
      country: rest.country.trim(),
      region: rest.region.trim(),
      tagline: rest.tagline.trim(),
      shortDescription: rest.shortDescription.trim(),
      startingPrice: Number(rest.startingPrice),
      bestSeason: rest.bestSeason.trim(),
      climate: rest.climate.trim(),
      experiencesCount: Number(rest.experiencesCount) || 12,
      categories: rest.categories?.length ? rest.categories : ['Luxury Retreat'],
      highlight: rest.highlight?.trim() || '',
      image: rest.image.trim(),
      gallery: gallery.length ? gallery : [rest.image.trim()],
      coordinates: { lat: Number(lat) || 0, lng: Number(lng) || 0 },
      isFeatured: Boolean(rest.isFeatured),
    };

    await onSave(payload, modal.editId);
    setModal({ open: false, editId: null, form: EMPTY_DEST });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-editorial text-3xl font-medium text-ocean-950">Destination Management ({filtered.length})</h2>
          <p className="mt-1 text-sm text-ink-500">Add, edit, feature, or remove destinations and manage cover &amp; gallery imagery.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 self-start rounded-full bg-ocean-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 transition hover:bg-ocean-800"
        >
          <Plus className="h-4 w-4" /> Add Destination
        </button>
      </div>

      <div className="flex items-center gap-2.5 rounded-3xl border border-ink-900/10 bg-ivory-50 px-4 py-3 shadow-card">
        <Search className="h-4 w-4 text-ocean-800" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search destinations by name, country, or region..."
          aria-label="Search destinations"
          className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No destinations found" description="Add a new destination or clear your search filter." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((dest) => (
            <div key={dest._id} className="flex items-center justify-between gap-4 rounded-3xl border border-ink-900/10 bg-ivory-50 p-4 shadow-card">
              <div className="flex min-w-0 items-center gap-4">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-ink-900/10"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-editorial text-2xl font-semibold text-ocean-950">{dest.name}</p>
                    {dest.isFeatured && (
                      <span className="rounded-full bg-gold-400/25 px-2.5 py-0.5 text-[10px] font-bold uppercase text-ocean-950">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-ink-500">
                    {dest.country} · {dest.region} · From {formatCurrency(dest.startingPrice)}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-500">
                    <Star className="h-3 w-3 fill-gold-500 text-gold-500" /> {dest.rating} · {(dest.gallery || []).length || 1} image(s)
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSave({ isFeatured: !dest.isFeatured }, dest._id)}
                  className="rounded-full border border-ink-900/15 px-3 py-1.5 text-[11px] font-semibold text-ocean-900 hover:bg-sand-100"
                >
                  {dest.isFeatured ? 'Unfeature' : 'Feature'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(dest)}
                  aria-label={`Edit ${dest.name}`}
                  className="rounded-full border border-ink-900/15 p-2 text-ocean-900 hover:bg-sand-100"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(dest)}
                  aria-label={`Delete ${dest.name}`}
                  className="rounded-full border border-red-200 p-2 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modal.open}
        onClose={() => setModal({ open: false, editId: null, form: EMPTY_DEST })}
        subtitle="Atlas Curation"
        title={modal.editId ? 'Edit Destination' : 'Add Destination'}
      >
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Destination Name"
            value={modal.form.name}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, name: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Country"
            value={modal.form.country}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, country: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Region (e.g. Southeast Asia)"
            value={modal.form.region}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, region: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm"
          />
          <input
            type="number"
            required
            min={1000}
            placeholder="Starting Price (INR)"
            value={modal.form.startingPrice}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, startingPrice: Number(e.target.value) } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Best Season (e.g. Apr – Oct)"
            value={modal.form.bestSeason}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, bestSeason: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Climate (e.g. 24°C · Mild)"
            value={modal.form.climate}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, climate: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Tagline"
            value={modal.form.tagline}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, tagline: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm sm:col-span-2"
          />
          <textarea
            rows={2}
            required
            placeholder="Short description"
            value={modal.form.shortDescription}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, shortDescription: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">Cover Image URL</label>
            <div className="mt-1 flex items-center gap-3">
              <input
                type="url"
                required
                placeholder="https://..."
                value={modal.form.image}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, image: e.target.value } })}
                className="w-full rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-sm"
              />
              {modal.form.image && (
                <img src={modal.form.image} alt="Preview" className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-ink-900/10" />
              )}
            </div>
          </div>
          <textarea
            rows={2}
            placeholder="Gallery Image URLs (one per line or comma-separated)"
            value={modal.form.galleryText}
            onChange={(e) => setModal({ ...modal, form: { ...modal.form, galleryText: e.target.value } })}
            className="rounded-xl border border-ink-900/15 px-3.5 py-2.5 text-xs sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">Categories</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = (modal.form.categories || []).includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      active ? 'bg-ocean-900 text-ivory-50' : 'border border-ink-900/15 text-ink-600'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-ocean-950 sm:col-span-2">
            <input
              type="checkbox"
              checked={Boolean(modal.form.isFeatured)}
              onChange={(e) => setModal({ ...modal, form: { ...modal.form, isFeatured: e.target.checked } })}
            />
            Feature this destination on homepage atlas
          </label>
          <button type="submit" className="mt-2 rounded-full bg-ocean-900 py-3 text-xs font-semibold uppercase tracking-wider text-ivory-50 sm:col-span-2">
            Save Destination
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        danger
        loading={deleting}
        title="Delete Destination"
        description={`Are you sure you want to delete "${confirmDelete?.name}"? Associated packages or historical bookings will not be deleted.`}
        confirmLabel="Delete Destination"
        onConfirm={async () => {
          if (!confirmDelete) return;
          setDeleting(true);
          try {
            await onDelete(confirmDelete._id, confirmDelete.name);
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
