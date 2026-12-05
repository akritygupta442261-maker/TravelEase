import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Compass, Heart, Star } from 'lucide-react';
import EditorialImage from './EditorialImage';
import { formatCurrency } from '../utils/formatters';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export default function DestinationCard({ destination, index = 0 }) {
  const { isSaved, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const saved = isSaved(destination.id);

  const handleToggleFavorite = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const added = toggleWishlist(destination.id);
    showToast({
      type: added ? 'success' : 'info',
      title: added ? `Saved ${destination.name}` : `Removed ${destination.name}`,
      description: added ? 'Added to your TravelEase wishlist.' : 'Removed from saved destinations.',
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="te-card-hover group flex flex-col overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card"
    >
      <div className="relative h-72 overflow-hidden">
        <EditorialImage src={destination.image} alt={`${destination.name}, ${destination.country}`} wrapperClassName="h-full w-full" className="group-hover:scale-105" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ocean-950/80 via-ocean-950/15 to-transparent" />

        <div className="absolute inset-x-4 top-4 flex items-center justify-between">
          <span className="rounded-full border border-white/25 bg-ocean-950/55 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory-50 backdrop-blur-md">
            {destination.country}
          </span>
          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label={saved ? `Remove ${destination.name} from wishlist` : `Save ${destination.name} to wishlist`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-ocean-950/55 text-ivory-50 backdrop-blur-md transition hover:scale-105 hover:border-gold-300"
          >
            <Heart className={`h-4 w-4 transition ${saved ? 'fill-gold-400 text-gold-400' : 'text-ivory-100'}`} />
          </button>
        </div>

        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between text-ivory-50">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-gold-300">{destination.bestSeason}</p>
            <h3 className="font-editorial text-3xl font-semibold leading-none text-white">{destination.name}</h3>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-ocean-950/65 px-2.5 py-1 text-xs font-medium backdrop-blur-md">
            <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
            <span>{destination.rating}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-ocean-700">
            <Compass className="h-3.5 w-3.5 text-gold-600" />
            {destination.experiencesCount} Curated Experiences Available
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">{destination.shortDescription}</p>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-ink-900/10 pt-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400">Starting From</span>
            <span className="font-editorial text-2xl font-semibold text-ocean-950">{formatCurrency(destination.startingPrice)}</span>
            <span className="text-xs text-ink-400"> / guest</span>
          </div>

          <Link to={`/destinations/${destination.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-ocean-900 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-ivory-50 transition hover:bg-ocean-800">
            Explore
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
