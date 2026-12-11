import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CloudSun, Compass, Droplets, Heart, Sparkles, Star, Sun, Utensils } from 'lucide-react';
import EditorialImage from '../components/EditorialImage';
import PackageCard from '../components/PackageCard';
import ReviewSection from '../components/ReviewSection';
import DestinationMap from '../components/DestinationMap';
import Modal from '../components/Modal';
import { DESTINATIONS, PACKAGES } from '../data/catalogData';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { trackUserActivity } from '../services/activityService';
import { formatCurrency } from '../utils/formatters';

export default function DestinationDetailPage() {
  const { slug } = useParams();
  const { isSaved, toggleWishlist } = useWishlist();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [lightboxImage, setLightboxImage] = useState(null);

  const destination = DESTINATIONS.find((d) => d.slug === slug) || DESTINATIONS[0];

  useEffect(() => {
    if (!destination) return;
    trackUserActivity({
      type: 'destination_view',
      targetType: 'destination',
      targetId: destination._id || destination.id,
      targetSlug: destination.slug,
      targetName: `${destination.name}, ${destination.country}`,
      metadata: {
        country: destination.country,
        image: destination.image,
      },
      user,
    });
  }, [destination?.slug, destination?.country, destination?.image, destination?._id, destination?.id, destination?.name, user]);
  const saved = isSaved(destination.id);
  const relatedPackages = PACKAGES.filter((p) => p.destinationSlug === destination.slug || p.destination.toLowerCase().includes(destination.name.toLowerCase()));

  const handleToggleWishlist = () => {
    const added = toggleWishlist(destination.id);
    showToast({ type: added ? 'success' : 'info', title: added ? `Saved ${destination.name}` : `Removed ${destination.name}` });
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24">
      <div className="relative h-[68vh] min-h-[460px] overflow-hidden bg-ocean-950">
        <EditorialImage src={destination.image} alt={destination.name} eager wrapperClassName="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-ocean-950 via-ocean-950/45 to-ocean-950/35" />
        <div className="te-container relative z-10 flex h-full flex-col justify-end pb-12 text-ivory-50">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <Link to="/explore" className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-ocean-950/55 px-4 py-1.5 text-xs font-medium text-ivory-100 backdrop-blur-md hover:border-gold-300">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Explorer
            </Link>
            <button type="button" onClick={handleToggleWishlist} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-ocean-950/60 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ivory-50 backdrop-blur-md hover:border-gold-300">
              <Heart className={`h-4 w-4 ${saved ? 'fill-gold-400 text-gold-400' : ''}`} />
              {saved ? 'Saved to Wishlist' : 'Save Destination'}
            </button>
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-300">{destination.country} · {destination.region}</span>
          <h1 className="mt-2 font-editorial text-5xl font-medium text-white sm:text-6xl lg:text-7xl">{destination.name}</h1>
          <p className="mt-3 max-w-2xl text-sm text-ivory-200/85 sm:text-base">{destination.tagline}</p>
        </div>
      </div>

      <div className="te-container mt-12 grid gap-10 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-8">
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(destination.gallery || [destination.image]).map((imgUrl, idx) => (
              <button key={`${imgUrl}-${idx}`} type="button" onClick={() => setLightboxImage(imgUrl)} className="group relative h-28 overflow-hidden rounded-2xl border border-ink-900/10 sm:h-32">
                <EditorialImage src={imgUrl} alt={`${destination.name} gallery ${idx + 1}`} wrapperClassName="h-full w-full" className="group-hover:scale-110" />
              </button>
            ))}
          </section>

          <section className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card sm:p-8">
            <span className="te-eyebrow">Editorial Overview</span>
            <h2 className="mt-2 font-editorial text-3xl font-medium text-ocean-950">Spirit of {destination.name}</h2>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink-700 sm:text-base">
              {(destination.overview || [destination.shortDescription]).map((para, i) => <p key={i}>{para}</p>)}
            </div>
          </section>

          {destination.weather && (
            <section className="rounded-3xl border border-ink-900/10 bg-sand-100/75 p-7 sm:p-8">
              <span className="te-eyebrow">Climate &amp; Timing</span>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-ocean-950">Weather &amp; Best Window</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-ivory-50 p-4">
                  <CloudSun className="h-5 w-5 text-gold-600" />
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Temperature</p>
                  <p className="mt-0.5 font-editorial text-2xl font-semibold text-ocean-950">{destination.weather.avgTemp}</p>
                </div>
                <div className="rounded-2xl bg-ivory-50 p-4">
                  <Sun className="h-5 w-5 text-gold-600" />
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Daylight</p>
                  <p className="mt-0.5 font-editorial text-2xl font-semibold text-ocean-950">{destination.weather.sunshine}</p>
                </div>
                <div className="rounded-2xl bg-ivory-50 p-4">
                  <Droplets className="h-5 w-5 text-gold-600" />
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Humidity</p>
                  <p className="mt-0.5 font-editorial text-2xl font-semibold text-ocean-950">{destination.weather.humidity}</p>
                </div>
              </div>
              <p className="mt-5 text-sm text-ink-700"><strong>Packing Note:</strong> {destination.weather.packingNote}</p>
            </section>
          )}

          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Signature Attractions</h2>
              <div className="mt-5 space-y-4">
                {(destination.attractions || []).map((attr) => (
                  <div key={attr.name} className="border-l-2 border-gold-500 pl-4">
                    <h3 className="text-sm font-semibold text-ocean-950">{attr.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-500">{attr.note}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Curated Things To Do</h2>
              <ul className="mt-5 space-y-3.5 text-sm text-ink-700">
                {(destination.thingsToDo || []).map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card">
              <div className="flex items-center gap-2"><Utensils className="h-4 w-4 text-gold-600" /><h2 className="font-editorial text-2xl font-semibold text-ocean-950">Culinary Highlights</h2></div>
              <div className="mt-5 space-y-4">
                {(destination.foodRecommendations || []).map((food) => (
                  <div key={food.dish}>
                    <p className="text-sm font-semibold text-ocean-950">{food.dish}</p>
                    <p className="mt-0.5 text-xs text-ink-500">{food.spot}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-ink-900/10 bg-ocean-900 p-7 text-ivory-100 shadow-card">
              <h2 className="font-editorial text-2xl font-semibold text-white">Insider Travel Tips</h2>
              <ul className="mt-5 space-y-3 text-sm leading-relaxed text-ivory-200/85">
                {(destination.travelTips || []).map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" /><span>{tip}</span></li>
                ))}
              </ul>
            </div>
          </section>

          <DestinationMap name={destination.name} country={destination.country} coordinates={destination.coordinates} />

          {relatedPackages.length > 0 && (
            <section className="space-y-5">
              <h2 className="font-editorial text-3xl font-medium text-ocean-950">Packages Featuring {destination.name}</h2>
              {relatedPackages.map((pkg, idx) => <PackageCard key={pkg.id} pkg={pkg} index={idx} />)}
            </section>
          )}

          <ReviewSection destinationId={destination._id || destination.id} targetTitle={destination.name} seedReviews={destination.reviews || []} />
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-gold-400/25 bg-ocean-950 p-7 text-ivory-100 shadow-editorial">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">Journey Snapshot</p>
            <p className="mt-2 font-editorial text-4xl font-semibold text-white">
              {formatCurrency(destination.startingPrice)}
              <span className="font-sans text-xs font-normal text-ivory-200/70"> / guest</span>
            </p>
            <div className="mt-6 space-y-4 border-t border-white/15 pt-5 text-sm">
              <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 text-ivory-200/75"><Calendar className="h-4 w-4 text-gold-300" /> Best Window</span><span className="font-medium text-white">{destination.bestSeason}</span></div>
              <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 text-ivory-200/75"><CloudSun className="h-4 w-4 text-gold-300" /> Climate</span><span className="font-medium text-white">{destination.climate}</span></div>
              <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 text-ivory-200/75"><Compass className="h-4 w-4 text-gold-300" /> Experiences</span><span className="font-medium text-white">{destination.experiencesCount} Curated</span></div>
              <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 text-ivory-200/75"><Star className="h-4 w-4 text-gold-300" /> Guest Rating</span><span className="font-medium text-white">{destination.rating} ({destination.reviewCount})</span></div>
            </div>
            <Link to={relatedPackages[0] ? `/packages/${relatedPackages[0].slug}` : '/packages'} className="mt-7 block w-full rounded-full bg-gold-400 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 transition hover:bg-gold-300">
              {relatedPackages[0] ? 'Explore Signature Package' : 'Browse All Packages'}
            </Link>
          </div>
        </aside>
      </div>

      <Modal isOpen={Boolean(lightboxImage)} onClose={() => setLightboxImage(null)} subtitle={destination.country} title={destination.name} maxWidth="max-w-4xl">
        {lightboxImage && <EditorialImage src={lightboxImage} alt={destination.name} eager wrapperClassName="h-[60vh] w-full rounded-2xl" />}
      </Modal>
    </div>
  );
}
