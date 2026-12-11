import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { verifyDigitalTicket } from '../services/bookingService';
import Loader from '../components/Loader';

export default function TicketVerificationPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const [lookupInput, setLookupInput] = useState(ticketId || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(Boolean(ticketId));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ticketId) {
      setLoading(false);
      setResult(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    setLookupInput(ticketId);
    verifyDigitalTicket(ticketId)
      .then((res) => {
        if (active) setResult(res);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to verify ticket.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ticketId]);

  const handleLookup = (e) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/verify-ticket/${encodeURIComponent(cleaned)}`);
  };

  if (loading) return <Loader label="Verifying TravelEase digital ticket..." />;

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container max-w-2xl">
        <div className="rounded-3xl border border-gold-400/30 bg-ivory-50 p-7 shadow-editorial sm:p-10">
          <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-gold-600">
            <Compass className="h-4 w-4" /> TravelEase Ticket Verification
          </div>
          <h1 className="mt-2 font-editorial text-3xl font-medium text-ocean-950 sm:text-4xl">
            Digital Pass Check
          </h1>
          <p className="mt-1 text-xs text-ink-500">
            Confirm authenticity and active booking status for any TravelEase QR travel ticket.
          </p>

          <form onSubmit={handleLookup} className="mt-5 flex gap-2">
            <div className="flex flex-1 items-center gap-2 rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5">
              <Search className="h-4 w-4 text-ocean-800" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Enter Ticket ID (e.g. TE-TKT-20261210-A1B2C3)"
                aria-label="Ticket ID"
                className="w-full bg-transparent font-mono text-xs uppercase text-ocean-950 placeholder:text-ink-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-2xl bg-ocean-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 hover:bg-ocean-800"
            >
              Verify
            </button>
          </form>

          {error && (
            <div className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-red-900">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-5 w-5 text-red-600" />
                Verification Error
              </div>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          )}

          {result && (
            <div className="mt-6 space-y-5">
              {result.valid ? (
                <div className="rounded-2xl border border-emerald-400/50 bg-emerald-50 p-5 text-emerald-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-7 w-7 text-emerald-700" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                          Valid Active Ticket
                        </p>
                        <h2 className="font-editorial text-2xl font-semibold">
                          {result.packageTitle || 'TravelEase Journey'}
                        </h2>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                      VERIFIED
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-emerald-900">{result.reason}</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-red-300 bg-red-50 p-5 text-red-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <XCircle className="h-7 w-7 text-red-600" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-red-700">
                          Invalid Ticket
                        </p>
                        <h2 className="font-editorial text-2xl font-semibold">
                          {result.bookingStatus === 'Cancelled'
                            ? 'Booking Cancelled'
                            : 'Verification Failed'}
                        </h2>
                      </div>
                    </div>
                    <span className="rounded-full bg-red-700 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                      INVALID
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-red-800">{result.reason}</p>
                </div>
              )}

              {result.bookingCode && (
                <div className="grid gap-3 rounded-2xl border border-ink-900/10 bg-sand-100/60 p-5 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Ticket ID</p>
                    <p className="mt-0.5 font-mono font-bold text-ocean-950">{result.ticketId}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Booking Reference</p>
                    <p className="mt-0.5 font-mono font-bold text-ocean-950">{result.bookingCode}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Guest Name</p>
                    <p className="mt-0.5 font-semibold text-ocean-950">{result.customerName || 'TravelEase Guest'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Destination</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-ocean-950">
                      <MapPin className="h-3.5 w-3.5 text-gold-600" />
                      {result.destinationName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Departure Date</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-ocean-950">
                      <Calendar className="h-3.5 w-3.5 text-gold-600" />
                      {result.departureDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Travelers</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-ocean-950">
                      <Users className="h-3.5 w-3.5 text-gold-600" />
                      {result.travelersCount} Travelers
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Booking Status</p>
                    <p className="mt-0.5 font-semibold text-ocean-950">{result.bookingStatus}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Payment Status</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-ocean-950">
                      <ShieldCheck className="h-3.5 w-3.5 text-gold-600" />
                      {result.paymentStatus}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-7 flex flex-wrap justify-between gap-3 border-t border-ink-900/10 pt-5">
            <Link
              to="/dashboard?tab=bookings"
              className="rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50 hover:bg-ocean-800"
            >
              My Bookings
            </Link>
            <Link
              to="/packages"
              className="rounded-full border border-ink-900/15 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-sand-100"
            >
              Explore Packages
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
