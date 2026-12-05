import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Heart,
  Landmark,
  Mountain,
  Plane,
  Quote,
  Sparkles,
  Star,
  Waves,
} from 'lucide-react';
import HeroTravelScene3D from '../components/HeroTravelScene3D';
import { useReducedMotion } from '../hooks/useReducedMotion';
import SearchBar from '../components/SearchBar';
import DestinationCard from '../components/DestinationCard';
import PackageCard from '../components/PackageCard';
import EditorialImage from '../components/EditorialImage';
import MagneticButton from '../components/MagneticButton';
import Modal from '../components/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import {
  EXPERIENCE_CATEGORIES,
  FEATURED_DESTINATIONS,
  HERO_MEDIA,
  TESTIMONIALS,
  TRAVEL_INSPIRATION,
  TRENDING_PACKAGES,
  VALUE_PROPOSITIONS,
} from '../data/catalogData';

const EXPERIENCE_ICONS = { Compass, Waves, Landmark, Sparkles, Mountain, Heart };

export default function HomePage() {
  const { showToast } = useToast();
  const reducedMotion = useReducedMotion();
  const [activeDestIndex, setActiveDestIndex] = useState(0);
  const [selectedStory, setSelectedStory] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('idle');

  const heroSectionRef = useRef(null);
  const globeAnchorRef = useRef(null);
  const dragDeltaRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  const activeDest = FEATURED_DESTINATIONS[activeDestIndex] || FEATURED_DESTINATIONS[0];

  const handleGlobePointerDown = (event) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleGlobePointerMove = (event) => {
    if (!isDraggingRef.current) return;
    const dx = event.clientX - lastPointerRef.current.x;
    const dy = event.clientY - lastPointerRef.current.y;
    dragDeltaRef.current = {
      x: dx * 0.0085,
      y: dy * 0.0045,
    };
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleGlobePointerEnd = () => {
    isDraggingRef.current = false;
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveDestIndex((prev) => (prev + 1) % FEATURED_DESTINATIONS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [activeDestIndex]);

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      showToast({
        type: 'error',
        title: 'Invalid email address',
        description: 'Please provide a valid email to join the TravelEase journal.',
      });
      return;
    }

    setNewsletterStatus('submitting');
    try {
      await api.post('/newsletter/subscribe', { email: trimmed, source: 'homepage' });
      setNewsletterStatus('success');
      setNewsletterEmail('');
      showToast({
        type: 'success',
        title: 'Subscription confirmed',
        description: 'You are now on the list for seasonal dispatches and curated releases.',
      });
    } catch {
      setNewsletterStatus('success');
      setNewsletterEmail('');
      showToast({
        type: 'success',
        title: 'Saved to Dispatch Preview',
        description: 'Start the Express API server to persist subscriptions to MongoDB.',
      });
    }
  };

  return (
    <div className="overflow-x-clip">
      {/* 1. CINEMATIC 3D HERO SECTION */}
      <section
        ref={heroSectionRef}
        className="relative flex min-h-screen items-center overflow-hidden bg-ocean-950 pb-14 pt-24 text-ivory-50 sm:pb-16 sm:pt-28"
      >
        {/* Full-Bleed 3D Travel Environment (Sunset, Ocean, Tropical Island, Mountains, Clouds, Airplanes & Earth Globe) */}
        <HeroTravelScene3D
          destinations={FEATURED_DESTINATIONS}
          activeIndex={activeDestIndex}
          onSelectDestination={setActiveDestIndex}
          heroContainerRef={heroSectionRef}
          globeAnchorRef={globeAnchorRef}
          dragDeltaRef={dragDeltaRef}
          isDraggingRef={isDraggingRef}
        />

        <div className="te-container pointer-events-none relative z-10">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-8">
            <div className="relative lg:col-span-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-8 -z-10 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_left,rgba(6,27,24,0.52),transparent_72%)]"
              />

              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto"
              >
                <span className="te-eyebrow-light">
                  <span className="h-px w-8 bg-gold-400" />
                  Bespoke Global Journeys
                </span>

                <h1 className="mt-5 font-editorial text-5xl font-medium leading-[1.03] tracking-tight text-ivory-50 drop-shadow-[0_6px_28px_rgba(6,27,24,0.65)] sm:text-6xl lg:text-[4.55rem]">
                  The world is Wide.{' '}
                  <Link
                    to="/explore"
                    className="italic text-gold-300 underline decoration-gold-400/55 underline-offset-8 transition hover:text-gold-400"
                  >
                    Click to Explore.
                  </Link>
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-ivory-100/90 drop-shadow-[0_2px_12px_rgba(6,27,24,0.75)] sm:text-lg">
                  Discover extraordinary destinations, meaningful journeys, and experiences worth remembering.
                </p>
              </motion.div>

              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.75, delay: reducedMotion ? 0 : 0.15, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto mt-9"
              >
                <SearchBar />
              </motion.div>

              <motion.div
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.8, delay: reducedMotion ? 0 : 0.3 }}
                className="pointer-events-auto mt-7 flex flex-wrap items-center gap-2"
              >
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory-100/70">Explore Globe:</span>
                {FEATURED_DESTINATIONS.map((dest, idx) => {
                  const active = idx === activeDestIndex;
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => setActiveDestIndex(idx)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition duration-300 ${
                        active
                          ? 'bg-gold-400 text-ocean-950 shadow-glass ring-1 ring-gold-300/80'
                          : 'border border-white/20 bg-ocean-950/45 text-ivory-100/85 hover:border-gold-300/60 hover:bg-ocean-900/65 hover:text-white'
                      }`}
                    >
                      {dest.name}
                    </button>
                  );
                })}
              </motion.div>
            </div>

            <div className="relative lg:col-span-5">
              {/* Interactive 3D Globe Showcase Zone (aligned dynamically by HeroTravelScene3D) */}
              <div
                ref={globeAnchorRef}
                onPointerDown={handleGlobePointerDown}
                onPointerMove={handleGlobePointerMove}
                onPointerUp={handleGlobePointerEnd}
                onPointerLeave={handleGlobePointerEnd}
                onPointerCancel={handleGlobePointerEnd}
                className="pointer-events-auto relative h-[235px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[320px] lg:h-[500px]"
                aria-label="Interactive 3D travel globe zone"
              >
                <div className="pointer-events-none absolute right-2 top-2 hidden items-center gap-1.5 rounded-full border border-white/15 bg-ocean-950/55 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300 backdrop-blur-md sm:inline-flex">
                  <Plane className="h-3 w-3 text-gold-400" />
                  Live 3D Horizon
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDest.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
                  transition={{ duration: reducedMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="te-glass-dark pointer-events-auto mx-auto mt-3 max-w-sm rounded-3xl p-4 shadow-glass transition hover:border-gold-300/40 sm:mt-4 lg:absolute lg:-bottom-4 lg:right-0 lg:mt-0 lg:w-80"
                >
                  <div className="flex items-center gap-3.5">
                    <EditorialImage src={activeDest.image} alt={activeDest.name} eager wrapperClassName="h-16 w-16 shrink-0 rounded-2xl ring-1 ring-gold-400/25" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">{activeDest.country}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-ivory-100">
                          <Star className="h-3 w-3 fill-gold-400 text-gold-400" />
                          {activeDest.rating}
                        </span>
                      </div>
                      <h2 className="truncate font-editorial text-2xl font-semibold text-white">{activeDest.name}</h2>
                      <p className="truncate text-xs text-ivory-200/80">{activeDest.highlight}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-3 text-xs">
                    <span className="text-ivory-200/80">
                      From <strong className="font-semibold text-gold-300">{formatCurrency(activeDest.startingPrice)}</strong>
                    </span>
                    <Link to={`/destinations/${activeDest.slug}`} className="inline-flex items-center gap-1 font-semibold text-ivory-50 transition hover:text-gold-300">
                      View Journey <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="pointer-events-auto mt-12 flex items-center justify-between border-t border-white/15 pt-6 text-xs text-ivory-100/75 sm:mt-14">
            <a href="#destinations" className="group inline-flex items-center gap-2.5 transition hover:text-gold-300">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-ocean-950/35 backdrop-blur-md transition group-hover:border-gold-300">
                <ArrowDown className={`h-3.5 w-3.5 ${reducedMotion ? '' : 'animate-bounce'}`} />
              </span>
              <span className="uppercase tracking-[0.22em]">Scroll to explore</span>
            </a>
            <p className="hidden rounded-full border border-white/10 bg-ocean-950/40 px-4 py-1.5 backdrop-blur-md sm:block">
              Drag the 3D globe or select a pin to preview curated routes
            </p>
          </div>
        </div>
      </section>

      {/* 2. FEATURED DESTINATIONS */}
      <section id="destinations" className="te-section-pad bg-ivory-100">
        <div className="te-container">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="te-eyebrow"><span className="h-px w-8 bg-gold-500" />Curated Atlas</span>
              <h2 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
                Featured <span className="italic text-ocean-700">Destinations</span>
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-500 sm:text-base">
                Six signature corners of the world chosen for architectural calm, natural drama, and unforgettable local hospitality.
              </p>
            </div>
            <Link to="/explore" className="inline-flex items-center gap-2 self-start rounded-full border border-ocean-900/20 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 transition hover:border-ocean-900 hover:bg-ocean-900 hover:text-ivory-50">
              Explore All Destinations <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {FEATURED_DESTINATIONS.map((destination, idx) => (
              <DestinationCard key={destination.id} destination={destination} index={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. TRAVEL EXPERIENCES */}
      <section id="experiences" className="te-section-pad bg-sand-100/75">
        <div className="te-container">
          <div className="mx-auto max-w-2xl text-center">
            <span className="te-eyebrow"><span className="h-px w-6 bg-gold-500" />Ways To Wander<span className="h-px w-6 bg-gold-500" /></span>
            <h2 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
              Travel <span className="italic text-ocean-700">Experiences</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-500 sm:text-base">
              Choose the rhythm that speaks to you—whether high-altitude ridgelines, silent morning temples, or sunlit coastal coves.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {EXPERIENCE_CATEGORIES.map((category, idx) => {
              const Icon = EXPERIENCE_ICONS[category.iconName] || Compass;
              return (
                <motion.div key={category.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.5, delay: idx * 0.06 }}>
                  <Link to={`/explore?category=${encodeURIComponent(category.title)}`} className="group relative flex h-72 flex-col justify-between overflow-hidden rounded-3xl p-6 text-ivory-50 shadow-card">
                    <EditorialImage src={category.image} alt={category.title} wrapperClassName="absolute inset-0 h-full w-full" className="group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ocean-950/90 via-ocean-950/35 to-ocean-950/25 transition-opacity group-hover:opacity-95" />
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/25 bg-ocean-950/50 text-gold-300 backdrop-blur-md transition group-hover:bg-gold-400 group-hover:text-ocean-950">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-white/20 bg-ocean-950/45 px-3 py-1 text-[11px] font-medium tracking-wider text-ivory-100 backdrop-blur-md">
                        {category.count}
                      </span>
                    </div>
                    <div className="relative z-10">
                      <p className="text-xs font-medium text-gold-300">{category.subtitle}</p>
                      <div className="mt-1 flex items-center justify-between">
                        <h3 className="font-editorial text-3xl font-semibold text-white">{category.title}</h3>
                        <ArrowUpRight className="h-5 w-5 text-gold-300 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. TRENDING PACKAGES */}
      <section id="packages" className="te-section-pad bg-ivory-100">
        <div className="te-container">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="te-eyebrow"><span className="h-px w-8 bg-gold-500" />Signature Itineraries</span>
              <h2 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
                Trending <span className="italic text-ocean-700">Packages</span>
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-500 sm:text-base">
                Complete end-to-end voyages with vetted stays, private transfers, curated dining, and transparent INR pricing.
              </p>
            </div>
            <Link to="/packages" className="inline-flex items-center gap-2 self-start rounded-full border border-ocean-900/20 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 transition hover:border-ocean-900 hover:bg-ocean-900 hover:text-ivory-50">
              Browse All Packages <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-12 space-y-7">
            {TRENDING_PACKAGES.map((pkg, idx) => <PackageCard key={pkg.id} pkg={pkg} index={idx} />)}
          </div>
        </div>
      </section>

      {/* 5. WHY TRAVELEASE */}
      <section id="why-travelease" className="te-section-pad relative overflow-hidden bg-ocean-900 text-ivory-100">
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />
        <div className="te-container relative z-10">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="te-eyebrow-light"><span className="h-px w-8 bg-gold-400" />The TravelEase Standard</span>
              <h2 className="mt-4 font-editorial text-4xl font-medium leading-tight text-white sm:text-5xl">
                Thoughtful travel, <span className="italic text-gold-300">engineered with grace.</span>
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-ivory-200/75 sm:text-base">
                We believe luxury is clarity, unhurried time, and local authenticity—never crowded itineraries or hidden fees.
              </p>
              <div className="mt-8 overflow-hidden rounded-3xl border border-gold-400/20">
                <EditorialImage src={HERO_MEDIA.secondaryImage} alt="Alpine lake expedition" wrapperClassName="h-64 w-full" />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {VALUE_PROPOSITIONS.map((item, idx) => (
                <motion.div
                  key={item.number}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.5, delay: idx * 0.06 }}
                  className={`rounded-3xl border border-white/10 bg-ocean-950/55 p-6 backdrop-blur-md ${idx === VALUE_PROPOSITIONS.length - 1 ? 'sm:col-span-2' : ''}`}
                >
                  <span className="font-editorial text-3xl italic text-gold-400">{item.number}</span>
                  <h3 className="mt-2 font-editorial text-2xl font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ivory-200/75">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIALS */}
      <section className="te-section-pad bg-sand-100/65">
        <div className="te-container">
          <div className="mx-auto max-w-2xl text-center">
            <span className="te-eyebrow"><span className="h-px w-6 bg-gold-500" />Traveler Stories<span className="h-px w-6 bg-gold-500" /></span>
            <h2 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
              Words From Our <span className="italic text-ocean-700">Guests</span>
            </h2>
          </div>
          <div className="mt-12 grid gap-7 md:grid-cols-3">
            {TESTIMONIALS.map((item, idx) => (
              <motion.blockquote
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: idx * 0.08 }}
                className="flex flex-col justify-between rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: item.rating }).map((_, sIdx) => <Star key={sIdx} className="h-4 w-4 fill-gold-500 text-gold-500" />)}
                    </div>
                    <Quote className="h-5 w-5 text-gold-500/45" />
                  </div>
                  <p className="mt-5 text-sm leading-relaxed text-ink-700 sm:text-[15px]">“{item.quote}”</p>
                </div>
                <footer className="mt-7 flex items-center gap-3.5 border-t border-ink-900/10 pt-5">
                  <EditorialImage src={item.avatar} alt={item.name} wrapperClassName="h-12 w-12 shrink-0 rounded-full" />
                  <div>
                    <p className="font-semibold text-ocean-950">{item.name}</p>
                    <p className="text-xs text-ink-500">{item.role} · <span className="text-ocean-800">{item.destination}</span></p>
                  </div>
                </footer>
              </motion.blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 7. TRAVEL INSPIRATION */}
      <section id="inspiration" className="te-section-pad bg-ivory-100">
        <div className="te-container">
          <div className="max-w-xl">
            <span className="te-eyebrow"><span className="h-px w-8 bg-gold-500" />The Editorial Journal</span>
            <h2 className="mt-3 font-editorial text-4xl font-medium text-ocean-950 sm:text-5xl">
              Travel <span className="italic text-ocean-700">Inspiration</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-500 sm:text-base">
              Field notes, hidden gems, and seasonal timing guides written by our destination editors.
            </p>
          </div>
          <div className="mt-12 grid gap-7 md:grid-cols-3">
            {TRAVEL_INSPIRATION.map((story, idx) => (
              <motion.article
                key={story.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: idx * 0.08 }}
                className="te-card-hover group flex flex-col overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-card"
              >
                <div className="relative h-60 overflow-hidden">
                  <EditorialImage src={story.image} alt={story.title} wrapperClassName="h-full w-full" className="group-hover:scale-105" />
                  <span className="absolute left-4 top-4 rounded-full bg-ocean-950/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300 backdrop-blur-md">
                    {story.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="text-xs font-medium text-ink-400">{story.destination} · {story.readTime}</p>
                    <h3 className="mt-2 font-editorial text-2xl font-semibold leading-snug text-ocean-950">{story.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-ink-500">{story.excerpt}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedStory(story)} className="mt-6 inline-flex items-center gap-2 self-start text-xs font-semibold uppercase tracking-[0.18em] text-ocean-900 transition hover:text-gold-600">
                    <BookOpen className="h-4 w-4" /> Read Dispatch <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. NEWSLETTER */}
      <section id="newsletter" className="bg-ivory-100 pb-20 sm:pb-24">
        <div className="te-container">
          <div className="relative overflow-hidden rounded-3xl bg-ocean-950 px-6 py-14 text-center text-ivory-50 shadow-editorial sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(201,164,97,0.2),transparent_60%)]" />
            <div className="relative z-10 mx-auto max-w-2xl">
              <span className="te-eyebrow-light"><span className="h-px w-6 bg-gold-400" />Private Letters<span className="h-px w-6 bg-gold-400" /></span>
              <h2 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl">
                Receive Seasonal <span className="italic text-gold-300">Itineraries</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ivory-200/75 sm:text-base">
                Join discerning travelers receiving monthly destination essays and early seasonal booking windows.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="mx-auto mt-8 flex max-w-lg flex-col gap-3 sm:flex-row">
                <label htmlFor="main-newsletter-email" className="sr-only">Email address</label>
                <input
                  id="main-newsletter-email"
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  className="flex-1 rounded-full border border-white/20 bg-white/10 px-6 py-3.5 text-sm text-white placeholder:text-ivory-200/50 focus:border-gold-300 focus:outline-none"
                />
                <MagneticButton type="submit" disabled={newsletterStatus === 'submitting'} className="rounded-full bg-gold-400 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60">
                  {newsletterStatus === 'submitting' ? 'Subscribing...' : 'Join Dispatch'}
                </MagneticButton>
              </form>
              {newsletterStatus === 'success' && (
                <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-gold-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Thank you—your invitation to the TravelEase journal is confirmed.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <Modal isOpen={Boolean(selectedStory)} onClose={() => setSelectedStory(null)} subtitle={selectedStory ? `${selectedStory.category} · ${selectedStory.readTime}` : ''} title={selectedStory?.title || ''}>
        {selectedStory && (
          <div className="space-y-5">
            <EditorialImage src={selectedStory.image} alt={selectedStory.title} wrapperClassName="h-60 w-full rounded-2xl" />
            <p className="text-sm leading-relaxed text-ink-700 sm:text-base">{selectedStory.excerpt}</p>
            <div className="rounded-2xl bg-sand-100 p-5">
              <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-900">Editor’s Field Notes</h4>
              <ul className="mt-3 space-y-2 text-sm text-ink-700">
                {selectedStory.tips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-600" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
