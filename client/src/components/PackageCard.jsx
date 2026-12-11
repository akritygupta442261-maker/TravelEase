import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarDays, Check, Clock, MapPin, Star } from 'lucide-react';
import EditorialImage from './EditorialImage';
import Modal from './Modal';
import { formatCurrency } from '../utils/formatters';

export default function PackageCard({ pkg, index = 0 }) {
  const [itineraryOpen, setItineraryOpen] = useState(false);
  const destinationLabel =
    pkg.destinationName ||
    (typeof pkg.destination === 'object'
      ? `${pkg.destination?.name || ''}${pkg.destination?.country ? `, ${pkg.destination.country}` : ''}`
      : pkg.destination) ||
    'Curated Destination';
  const itinerary = Array.isArray(pkg.itinerary) ? pkg.itinerary : [];
  const includedServices = Array.isArray(pkg.includedServices) ? pkg.includedServices : [];

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.55, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="te-card-hover group grid overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card lg:grid-cols-12"
      >
        <div className="relative h-64 overflow-hidden lg:col-span-5 lg:h-full lg:min-h-[330px]">
          <EditorialImage src={pkg.image} alt={pkg.title} wrapperClassName="h-full w-full" className="group-hover:scale-105" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ocean-950/65 via-transparent to-transparent" />
          <span className="absolute left-4 top-4 rounded-full bg-gold-400 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-ocean-950">
            {pkg.badge}
          </span>
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-ocean-800">
                <MapPin className="h-3.5 w-3.5 text-gold-600" />
                {destinationLabel}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-ink-700">
                <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                {pkg.rating} ({pkg.reviewsCount} reviews)
              </span>
            </div>

            <h3 className="mt-2 font-editorial text-2xl font-semibold leading-snug text-ocean-950 sm:text-3xl">{pkg.title}</h3>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-500">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1 font-medium text-ocean-900">
                <Clock className="h-3.5 w-3.5 text-gold-600" />
                {pkg.duration}
              </span>
              <button
                type="button"
                onClick={() => setItineraryOpen(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-ocean-800 underline decoration-gold-500/60 underline-offset-4 transition hover:text-gold-600"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                View Itinerary ({itinerary.length} {itinerary.length === 1 ? 'phase' : 'phases'})
              </button>
            </div>

            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {includedServices.map((service) => (
                <li key={service} className="flex items-start gap-2 text-xs leading-relaxed text-ink-700">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ocean-700" />
                  <span>{service}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-ink-900/10 pt-4">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400">All-Inclusive From</span>
              <span className="font-editorial text-3xl font-semibold text-ocean-950">{formatCurrency(pkg.price)}</span>
              <span className="text-xs text-ink-500"> / person</span>
            </div>
            <Link to={`/packages/${pkg.slug}`} className="rounded-full bg-ocean-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50 transition hover:bg-ocean-800">
              Book Now
            </Link>
          </div>
        </div>
      </motion.article>

      <Modal isOpen={itineraryOpen} onClose={() => setItineraryOpen(false)} subtitle={`${destinationLabel} · ${pkg.duration}`} title={pkg.title}>
        <div className="space-y-4">
          {itinerary.length > 0 ? (
            itinerary.map((step) => (
              <div key={step.day} className="rounded-2xl border border-ink-900/10 bg-sand-100/60 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">{step.day}</span>
                <h4 className="mt-1 font-editorial text-xl font-semibold text-ocean-950">{step.title}</h4>
                {step.detail && <p className="mt-1 text-xs text-ink-600">{step.detail}</p>}
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-ink-900/10 bg-sand-100/60 p-4 text-sm text-ink-700">
              {pkg.description}
            </div>
          )}
          <div className="flex justify-end pt-2">
            <Link to={`/packages/${pkg.slug}`} onClick={() => setItineraryOpen(false)} className="rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50">
              Continue to Booking
            </Link>
          </div>
        </div>
      </Modal>
    </>
  );
}
