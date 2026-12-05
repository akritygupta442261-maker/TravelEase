import { ExternalLink, MapPin } from 'lucide-react';

export default function DestinationMap({ name, country, coordinates }) {
  const lat = coordinates?.lat ?? 0;
  const lng = coordinates?.lng ?? 0;
  const x = ((lng + 180) / 360) * 800;
  const y = ((90 - lat) / 180) * 380;
  const osmUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=9/${lat}/${lng}`;

  return (
    <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-ocean-950 text-ivory-100 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <MapPin className="h-4 w-4 text-gold-400" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">Cartographic Coordinate</p>
            <p className="text-sm font-medium text-white">{name}, {country} ({lat.toFixed(2)}°, {lng.toFixed(2)}°)</p>
          </div>
        </div>
        <a href={osmUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-medium text-ivory-100 transition hover:border-gold-300 hover:text-gold-300">
          Open Live Map
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="relative h-64 w-full bg-[radial-gradient(circle_at_center,rgba(26,82,72,0.55),#061B18)]">
        <svg viewBox="0 0 800 380" className="h-full w-full" role="img" aria-label={`Map showing ${name}, ${country}`}>
          {Array.from({ length: 7 }).map((_, i) => (
            <line key={`h-${i}`} x1="0" y1={(i + 1) * 47.5} x2="800" y2={(i + 1) * 47.5} stroke="rgba(250, 247, 242, 0.08)" strokeDasharray="4 6" />
          ))}
          {Array.from({ length: 11 }).map((_, i) => (
            <line key={`v-${i}`} x1={(i + 1) * 66.6} y1="0" x2={(i + 1) * 66.6} y2="380" stroke="rgba(250, 247, 242, 0.08)" strokeDasharray="4 6" />
          ))}
          <line x1="0" y1="190" x2="800" y2="190" stroke="rgba(212,180,117,0.22)" />
          <line x1="400" y1="0" x2="400" y2="380" stroke="rgba(212,180,117,0.22)" />
          <circle cx={x} cy={y} r="36" fill="rgba(212,180,117,0.12)" />
          <circle cx={x} cy={y} r="22" fill="none" stroke="rgba(212,180,117,0.45)" strokeWidth="1.2" />
          <circle cx={x} cy={y} r="7" fill="#D4B475" stroke="#FAF7F2" strokeWidth="2" />
          <g transform={`translate(${Math.min(x + 14, 620)}, ${Math.max(y - 10, 28)})`}>
            <rect width="156" height="28" rx="14" fill="rgba(6, 27, 24, 0.9)" stroke="rgba(212, 180, 117, 0.45)" />
            <text x="14" y="18" fill="#FAF7F2" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
              {name}, {country}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
