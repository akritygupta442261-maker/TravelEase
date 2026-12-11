import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Eye, Heart, MapPin, PackageCheck, PlaneTakeoff, Trash2 } from 'lucide-react';
import EditorialImage from './EditorialImage';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80';

const GROUPS = [
  { id: 'all', label: 'All Activity' },
  { id: 'recentlyViewed', label: 'Recently Viewed' },
  { id: 'savedDestinations', label: 'Saved Destinations' },
  { id: 'packageSelected', label: 'Package Selected' },
  { id: 'bookedDestinations', label: 'Booked Destinations' },
];

const STATUS_BADGE = {
  'Recently Viewed': 'bg-sand-100 text-ocean-900 border border-ink-900/10',
  'Saved Destination': 'bg-gold-400/25 text-ocean-950 border border-gold-400/40',
  'Package Selected': 'bg-ocean-900/10 text-ocean-900 border border-ocean-900/15',
  'Checkout Selected': 'bg-amber-50 text-amber-900 border border-amber-300/60',
  'Booked Destination': 'bg-emerald-700 text-white border border-emerald-700',
};

export default function DashboardMyDestinations({
  summary = {
    recentlyViewed: [],
    savedDestinations: [],
    packageSelected: [],
    bookedDestinations: [],
  },
  loading = false,
  onRemoveActivity,
}) {
  const [groupFilter, setGroupFilter] = useState('all');

  const counts = {
    recentlyViewed: summary.recentlyViewed?.length || 0,
    savedDestinations: summary.savedDestinations?.length || 0,
    packageSelected: summary.packageSelected?.length || 0,
    bookedDestinations: summary.bookedDestinations?.length || 0,
  };
  const totalCount =
    counts.recentlyViewed +
    counts.savedDestinations +
    counts.packageSelected +
    counts.bookedDestinations;

  const sections = useMemo(() => {
    const allSections = [
      {
        key: 'recentlyViewed',
        title: 'Recently Viewed Destinations',
        icon: Eye,
        emptyText: 'Explore destination pages to build your browsing trail.',
        items: summary.recentlyViewed || [],
      },
      {
        key: 'savedDestinations',
        title: 'Saved Destinations',
        icon: Heart,
        emptyText: 'Save destinations to your wishlist while exploring.',
        items: summary.savedDestinations || [],
      },
      {
        key: 'packageSelected',
        title: 'Package Selected for Travel',
        icon: PackageCheck,
        emptyText: 'Select any curated travel package or open checkout to track it here.',
        items: summary.packageSelected || [],
      },
      {
        key: 'bookedDestinations',
        title: 'Booked Destinations',
        icon: PlaneTakeoff,
        emptyText: 'Confirmed paid trips will appear here automatically.',
        items: summary.bookedDestinations || [],
      },
    ];
    return groupFilter === 'all'
      ? allSections
      : allSections.filter((s) => s.key === groupFilter);
  }, [summary, groupFilter]);

  if (loading) {
    return (
      <div className="rounded-3xl bg-ivory-50 p-10 text-center text-sm text-ink-500">
        Loading your destination activity...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">
            <Compass className="h-3.5 w-3.5" /> Personal Destination Trail
          </span>
          <h2 className="mt-1 font-editorial text-3xl text-ocean-950">
            My Destinations ({totalCount})
          </h2>
          <p className="text-sm text-ink-500">
            Track destinations you viewed, saved to wishlist, selected in packages, or confirmed as trips.
          </p>
        </div>

        <Link
          to="/explore"
          className="self-start rounded-full border border-ocean-900/20 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-ocean-900 hover:text-ivory-50 sm:self-auto"
        >
          Explore Destinations
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {GROUPS.map((g) => {
          const count = g.id === 'all' ? totalCount : counts[g.id] || 0;
          const active = groupFilter === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-ocean-900 text-ivory-50'
                  : 'border border-ink-900/15 bg-ivory-50 text-ink-700 hover:border-ocean-900/35'
              }`}
            >
              {g.label} ({count})
            </button>
          );
        })}
      </div>

      {sections.map((section) => {
        const Icon = section.icon;
        return (
          <section key={section.key} className="space-y-4">
            <div className="flex items-center gap-2 border-b border-ink-900/10 pb-2">
              <Icon className="h-4 w-4 text-gold-600" />
              <h3 className="font-editorial text-2xl font-medium text-ocean-950">
                {section.title} ({section.items.length})
              </h3>
            </div>

            {section.items.length === 0 ? (
              <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-8 text-center shadow-card">
                <p className="text-xs text-ink-500">{section.emptyText}</p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map((item) => {
                  const detailHref = item.slug
                    ? `/destinations/${item.slug}`
                    : item.packageSlug
                    ? `/packages/${item.packageSlug}`
                    : '/explore';

                  return (
                    <article
                      key={item.id}
                      className="flex flex-col overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card transition hover:-translate-y-0.5"
                    >
                      <div className="relative h-44 overflow-hidden bg-sand-100">
                        <EditorialImage
                          src={item.image || FALLBACK_IMAGE}
                          alt={item.name}
                          wrapperClassName="h-full w-full"
                        />
                        <span
                          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                            STATUS_BADGE[item.status] || 'bg-sand-100 text-ocean-900'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-gold-700">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span>{item.country || 'International Destination'}</span>
                          </div>
                          <h4 className="mt-1 font-editorial text-2xl font-semibold text-ocean-950">
                            {item.name}
                          </h4>
                          {item.packageTitle && (
                            <p className="mt-1 text-xs text-ink-600">
                              Package: <span className="font-medium text-ocean-900">{item.packageTitle}</span>
                            </p>
                          )}
                          {item.bookingCode && (
                            <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                              Booking Ref: {item.bookingCode}
                            </p>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-2 border-t border-ink-900/10 pt-3">
                          <Link
                            to={detailHref}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ocean-900 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-ivory-50 transition hover:bg-ocean-800"
                          >
                            View Details
                          </Link>

                          {item.removable && onRemoveActivity && (
                            <button
                              type="button"
                              onClick={() => onRemoveActivity(item)}
                              title="Remove from activity history"
                              aria-label={`Remove ${item.name} activity`}
                              className="inline-flex items-center gap-1 rounded-full border border-ink-900/15 px-3 py-1.5 text-[11px] font-medium text-ink-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3 w-3" />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
