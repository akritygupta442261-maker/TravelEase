import { Link } from 'react-router-dom';
import { VALUE_PROPOSITIONS } from '../data/catalogData';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container max-w-4xl">
        <span className="te-eyebrow"><span className="h-px w-8 bg-gold-500" />Our Story</span>
        <h1 className="mt-3 font-editorial text-5xl font-medium text-ocean-950 sm:text-6xl">
          Crafted for travelers who value <span className="italic text-ocean-700">depth over haste.</span>
        </h1>
        <p className="mt-6 text-base leading-relaxed text-ink-700 sm:text-lg">
          TravelEase was founded by destination editors, architectural curators, and logistics engineers to replace crowded, opaque tour packages with luminous, deeply personal journeys.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {VALUE_PROPOSITIONS.map((prop) => (
            <div key={prop.number} className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card">
              <span className="font-editorial text-3xl italic text-gold-600">{prop.number}</span>
              <h2 className="mt-2 font-editorial text-2xl font-semibold text-ocean-950">{prop.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{prop.description}</p>
            </div>
          ))}
        </div>
        <div className="mt-12">
          <Link to="/explore" className="inline-flex rounded-full bg-ocean-900 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50 transition hover:bg-ocean-800">
            Explore Destinations
          </Link>
        </div>
      </div>
    </div>
  );
}
