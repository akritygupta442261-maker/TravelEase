import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import Modal from './Modal';

export default function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [legalModal, setLegalModal] = useState(null);

  if (isAuthenticated && isAdmin) {
    return (
      <footer className="relative bg-ocean-950 text-ivory-100">
        <div className="te-hairline-gold opacity-50" />
        <div className="te-container flex flex-col items-center justify-between gap-3 py-6 text-xs text-ivory-200/70 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <Shield className="h-4 w-4 text-gold-400" />
            <span className="font-medium text-ivory-50">TravelEase Operations Console</span>
            <span className="text-ivory-200/50">· Role-Protected Admin Workspace</span>
          </div>
          <p>© {new Date().getFullYear()} TravelEase Voyages Inc. All rights reserved.</p>
        </div>
      </footer>
    );
  }

  const handleMiniSubscribe = async (event) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      showToast({
        type: 'error',
        title: 'Valid email required',
        description: 'Please enter a valid email address for our editorial dispatch.',
      });
      return;
    }
    try {
      await api.post('/newsletter/subscribe', { email: trimmed, source: 'footer' });
      setEmail('');
      showToast({
        type: 'success',
        title: 'Welcome to TravelEase Dispatch',
        description: `Seasonal itineraries and private previews will be sent to ${trimmed}.`,
      });
    } catch {
      setEmail('');
      showToast({
        type: 'success',
        title: 'Saved to Dispatch Preview',
        description: `${trimmed} queued (connect MongoDB server to persist).`,
      });
    }
  };

  return (
    <footer className="relative bg-ocean-950 text-ivory-100">
      <div className="te-hairline-gold opacity-50" />
      <div className="te-container py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-400/40 bg-ocean-900 text-gold-300">
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3.6 9h16.8M3.6 15h16.8" />
                  <path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
                </svg>
              </span>
              <div>
                <span className="font-editorial text-2xl font-semibold tracking-tight text-ivory-50">
                  Travel<span className="italic text-gold-400">Ease</span>
                </span>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.28em] text-ivory-200/60">
                  Curated Voyages
                </span>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ivory-200/75">
              Designing deeply personal journeys across the world’s most restorative landscapes—from alpine sanctuaries and coastal villas to living heritage cities.
            </p>
            <div className="mt-6 space-y-2.5 text-xs text-ivory-200/75">
              <p className="flex items-center gap-2.5"><MapPin className="h-4 w-4 text-gold-400" />Mumbai · Zurich · New York</p>
              <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-gold-400" />+91 1800 555 0194 · 24/7 Concierge Desk</p>
              <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-gold-400" />concierge@travelease.voyage</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">Quick Links</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-ivory-200/75">
                <li><Link to="/" className="hover:text-gold-300">Home</Link></li>
                <li><Link to="/explore" className="hover:text-gold-300">Explore Places</Link></li>
                <li><Link to="/packages" className="hover:text-gold-300">Signature Packages</Link></li>
                <li><Link to="/about" className="hover:text-gold-300">Our Philosophy</Link></li>
                <li><Link to="/login" className="hover:text-gold-300">Traveler Login</Link></li>
                <li><Link to="/admin/login" className="text-gold-300 hover:underline">Admin Portal</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">Destinations</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-ivory-200/75">
                <li><Link to="/destinations/bali-indonesia" className="hover:text-gold-300">Bali, Indonesia</Link></li>
                <li><Link to="/destinations/swiss-alps-switzerland" className="hover:text-gold-300">Swiss Alps</Link></li>
                <li><Link to="/destinations/kyoto-japan" className="hover:text-gold-300">Kyoto, Japan</Link></li>
                <li><Link to="/destinations/santorini-greece" className="hover:text-gold-300">Santorini, Greece</Link></li>
                <li><Link to="/destinations/kashmir-india" className="hover:text-gold-300">Kashmir, India</Link></li>
                <li><Link to="/destinations/dubai-uae" className="hover:text-gold-300">Dubai, UAE</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">Resources</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-ivory-200/75">
                <li><a href="/#inspiration" className="hover:text-gold-300">Editorial Journal</a></li>
                <li><a href="/#experiences" className="hover:text-gold-300">Travel Styles</a></li>
                <li><Link to="/admin/register" className="hover:text-gold-300">Admin Registration</Link></li>
                <li><button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-gold-300">Privacy Policy</button></li>
                <li><button type="button" onClick={() => setLegalModal('terms')} className="hover:text-gold-300">Terms &amp; Conditions</button></li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">Private Dispatch</h3>
            <p className="mt-3 text-sm leading-relaxed text-ivory-200/75">
              Receive seasonal destination essays and early access to curated departures.
            </p>
            <form onSubmit={handleMiniSubscribe} className="mt-4 flex items-center gap-2">
              <label htmlFor="footer-email" className="sr-only">Email address</label>
              <input
                id="footer-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-ivory-50 placeholder:text-ivory-200/45 focus:border-gold-400 focus:outline-none"
              />
              <button type="submit" aria-label="Subscribe to newsletter" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-ocean-950 transition hover:bg-gold-300">
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-ivory-200/55 sm:flex-row">
          <p>© {new Date().getFullYear()} TravelEase Voyages Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-gold-300">Privacy Policy</button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-gold-300">Terms &amp; Conditions</button>
          </div>
        </div>
      </div>

      <Modal isOpen={Boolean(legalModal)} onClose={() => setLegalModal(null)} subtitle="TravelEase Governance" title={legalModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}>
        <p className="text-sm leading-relaxed text-ink-700">
          {legalModal === 'privacy'
            ? 'TravelEase collects only the information necessary to personalize itineraries, process verified reservations, and provide 24/7 concierge support. Passwords are protected via bcrypt hashing.'
            : 'All TravelEase packages display itemized INR pricing, local taxes, and transparent cancellation windows prior to checkout confirmation.'}
        </p>
      </Modal>
    </footer>
  );
}
