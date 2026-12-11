import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BedDouble, Car, Check, ChevronDown, Clock, MapPin, Star, Utensils, X } from 'lucide-react';
import EditorialImage from '../components/EditorialImage';
import BookingForm from '../components/BookingForm';
import PackageCard from '../components/PackageCard';
import ReviewSection from '../components/ReviewSection';
import { DESTINATIONS, PACKAGES } from '../data/catalogData';
import { useAuth } from '../context/AuthContext';
import { trackUserActivity } from '../services/activityService';
import { fetchPackageBySlug, fetchPackages } from '../services/catalogService';

export default function PackageDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const initialPkg = PACKAGES.find((p) => p.slug === slug) || PACKAGES[0];
  const [pkg, setPkg] = useState(initialPkg);
  const [allPackages, setAllPackages] = useState(PACKAGES);
  const [openDay, setOpenDay] = useState(0);

  useEffect(() => {
    let mounted = true;
    fetchPackageBySlug(slug).then(({ item }) => {
      if (mounted && item) setPkg(item);
    });
    fetchPackages({ limit: 100 }).then(({ items }) => {
      if (mounted && Array.isArray(items) && items.length > 0) {
        setAllPackages(items.filter((p) => p.isAvailable !== false));
      }
    });
    return () => {
      mounted = false;
    };
  }, [slug]);

  const destinationLabel =
    pkg?.destinationName ||
    (typeof pkg?.destination === 'object'
      ? `${pkg.destination?.name || ''}${pkg.destination?.country ? `, ${pkg.destination.country}` : ''}`
      : pkg?.destination) ||
    'Curated Destination';

  useEffect(() => {
    if (!pkg) return;
    trackUserActivity({
      type: 'package_view',
      targetType: 'package',
      targetId: pkg._id || pkg.id,
      targetSlug: pkg.slug,
      targetName: pkg.title,
      metadata: {
        destination: destinationLabel,
        destinationSlug: pkg.destinationSlug,
        image: pkg.image,
        price: pkg.price,
      },
      user,
    });
  }, [pkg?.slug, user, destinationLabel, pkg?.image, pkg?.destinationSlug, pkg?.price, pkg?._id, pkg?.id, pkg?.title]);

  const destinationObj = DESTINATIONS.find((d) => d.slug === pkg.destinationSlug);
  const relatedPackages = (pkg.relatedPackages?.length ? pkg.relatedPackages : allPackages)
    .filter((p) => (p._id || p.id) !== (pkg._id || pkg.id))
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container">
        <Link to="/packages" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-800 hover:text-gold-600">
          <ArrowLeft className="h-4 w-4" /> All Packages
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <div className="overflow-hidden rounded-3xl shadow-card">
              <EditorialImage src={pkg.image} alt={pkg.title} eager wrapperClassName="h-80 sm:h-[420px]" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-ink-500">
                <Link to={`/destinations/${pkg.destinationSlug}`} className="inline-flex items-center gap-1.5 font-semibold text-ocean-900 hover:text-gold-600">
                  <MapPin className="h-4 w-4 text-gold-600" /> {destinationLabel}
                </Link>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-gold-600" /> {pkg.duration}</span>
                <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-gold-500 text-gold-500" /> {pkg.rating} ({pkg.reviewsCount} reviews)</span>
              </div>
              <h1 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">{pkg.title}</h1>
              <p className="mt-4 text-sm leading-relaxed text-ink-700 sm:text-base">{pkg.description}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card">
                <BedDouble className="h-5 w-5 text-gold-600" />
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Accommodation</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-700">{pkg.hotelDetails}</p>
              </div>
              <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card">
                <Car className="h-5 w-5 text-gold-600" />
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Transportation</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-700">{pkg.transportation}</p>
              </div>
              <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card">
                <Utensils className="h-5 w-5 text-gold-600" />
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Dining Included</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-700">{pkg.meals}</p>
              </div>
            </div>

            <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Included Experiences &amp; Concierge Services</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {((pkg.activities?.length ? pkg.activities : pkg.includedServices) || []).map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-ink-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-ocean-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {Array.isArray(pkg.excludedServices) && pkg.excludedServices.length > 0 && (
                <div className="mt-6 border-t border-ink-900/10 pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">Not Included (Exclusions)</h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {pkg.excludedServices.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-ink-600">
                        <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {Array.isArray(pkg.itinerary) && pkg.itinerary.length > 0 && (
            <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Day-by-Day Itinerary</h2>
              <div className="mt-5 space-y-3">
                {pkg.itinerary.map((step, idx) => {
                  const isOpen = openDay === idx;
                  return (
                    <div key={step.day} className="overflow-hidden rounded-2xl border border-ink-900/10 bg-sand-100/60">
                      <button type="button" onClick={() => setOpenDay(isOpen ? -1 : idx)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 p-4 text-left">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">{step.day}</p>
                          <p className="mt-0.5 font-editorial text-xl font-semibold text-ocean-950">{step.title}</p>
                        </div>
                        <ChevronDown className={`h-4 w-4 shrink-0 text-ocean-900 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && step.detail && (
                        <div className="border-t border-ink-900/10 px-4 py-3.5 text-sm leading-relaxed text-ink-700">{step.detail}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            )}

            <ReviewSection packageId={pkg._id || pkg.id} targetTitle={pkg.title} seedReviews={destinationObj?.reviews || []} />

            <div className="space-y-5 pt-4">
              <h2 className="font-editorial text-3xl font-medium text-ocean-950">Related Curated Journeys</h2>
              {relatedPackages.map((rel, idx) => <PackageCard key={rel._id || rel.id} pkg={rel} index={idx} />)}
            </div>
          </div>

          <aside className="lg:col-span-4">
            <BookingForm pkg={pkg} />
          </aside>
        </div>
      </div>
    </div>
  );
}
