import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Compass, Search, Users } from 'lucide-react';
import MagneticButton from './MagneticButton';

export default function SearchBar({ initialQuery = '', className = '' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [date, setDate] = useState('');
  const [travelers, setTravelers] = useState('2');

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (date) params.set('date', date);
    if (travelers) params.set('travelers', travelers);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit} role="search" aria-label="Search destinations" className={`te-glass-dark rounded-3xl p-2.5 shadow-glass sm:rounded-full sm:p-2 ${className}`}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center sm:gap-0">
        <div className="flex items-center gap-3 rounded-2xl px-4 py-2.5 sm:col-span-5 sm:rounded-full sm:border-r sm:border-white/15">
          <Search className="h-4 w-4 shrink-0 text-gold-300" />
          <div className="min-w-0 flex-1">
            <label htmlFor="hero-search-query" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory-200/65">
              Destination or Style
            </label>
            <input
              id="hero-search-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Bali, Kashmir, Kyoto, Alpine..."
              className="w-full bg-transparent text-sm text-ivory-50 placeholder:text-ivory-200/45 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl px-4 py-2.5 sm:col-span-3 sm:rounded-none sm:border-r sm:border-white/15">
          <Calendar className="h-4 w-4 shrink-0 text-gold-300" />
          <div className="min-w-0 flex-1">
            <label htmlFor="hero-search-date" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory-200/65">
              Departure
            </label>
            <input
              id="hero-search-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-transparent text-sm text-ivory-50 [color-scheme:dark] focus:outline-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl px-4 py-2.5 sm:col-span-2">
          <Users className="h-4 w-4 shrink-0 text-gold-300" />
          <div className="min-w-0 flex-1">
            <label htmlFor="hero-search-travelers" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory-200/65">
              Travelers
            </label>
            <select
              id="hero-search-travelers"
              value={travelers}
              onChange={(e) => setTravelers(e.target.value)}
              className="w-full cursor-pointer bg-transparent text-sm text-ivory-50 focus:outline-none"
            >
              <option value="1" className="bg-ocean-950 text-ivory-50">1 Guest</option>
              <option value="2" className="bg-ocean-950 text-ivory-50">2 Guests</option>
              <option value="4" className="bg-ocean-950 text-ivory-50">4 Guests</option>
              <option value="6" className="bg-ocean-950 text-ivory-50">6+ Private</option>
            </select>
          </div>
        </div>
        <div className="sm:col-span-2 sm:pl-2">
          <MagneticButton type="submit" className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gold-400 px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 transition hover:bg-gold-300 sm:rounded-full">
            <Compass className="h-4 w-4" />
            Explore
          </MagneticButton>
        </div>
      </div>
    </form>
  );
}
