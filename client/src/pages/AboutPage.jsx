import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Send } from 'lucide-react';
import { VALUE_PROPOSITIONS } from '../data/catalogData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchMySupportTickets, submitSupportTicket } from '../services/supportService';

export default function AboutPage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bookingCode: '',
    subject: '',
    message: '',
    priority: 'Normal',
  });
  const [submitting, setSubmitting] = useState(false);
  const [myTickets, setMyTickets] = useState([]);

  useEffect(() => {
    if (user?.name || user?.email) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user?.name, user?.email]);

  useEffect(() => {
    if (!isAuthenticated || user?.isDemoSession) return;
    fetchMySupportTickets()
      .then((list) => setMyTickets(list))
      .catch(() => {});
  }, [isAuthenticated, user?.isDemoSession]);

  const handleSubmitSupport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await submitSupportTicket(form);
      setMyTickets((prev) => [created, ...prev]);
      setForm((prev) => ({ ...prev, bookingCode: '', subject: '', message: '' }));
      showToast({
        type: 'success',
        title: `Support Ticket ${created.ticketCode}`,
        description: 'Our concierge support team has received your inquiry.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to submit support query',
        description: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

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

        <section className="mt-16 rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card sm:p-9">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
            <LifeBuoy className="h-4 w-4" />
            Concierge Support Desk
          </div>
          <h2 className="mt-2 font-editorial text-3xl font-medium text-ocean-950">
            Questions, Booking Help &amp; Inquiries
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Send a message directly to our operations and concierge team.
          </p>

          <form onSubmit={handleSubmitSupport} className="mt-6 grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              minLength={2}
              placeholder="Your Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none"
            />
            <input
              type="text"
              placeholder="Booking Reference (Optional, e.g. TE-...)"
              value={form.bookingCode}
              onChange={(e) => setForm({ ...form, bookingCode: e.target.value })}
              className="rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none"
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none"
            >
              <option value="Low">Low Priority</option>
              <option value="Normal">Normal Priority</option>
              <option value="High">High Priority</option>
            </select>
            <input
              type="text"
              required
              minLength={3}
              placeholder="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none sm:col-span-2"
            />
            <textarea
              rows={4}
              required
              minLength={5}
              placeholder="Describe your inquiry, booking change, or complaint..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-3 text-sm focus:outline-none sm:col-span-2"
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-ocean-900 px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50 transition hover:bg-ocean-800 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Submitting...' : 'Submit Support Request'}
              </button>
            </div>
          </form>

          {myTickets.length > 0 && (
            <div className="mt-8 space-y-3 border-t border-ink-900/10 pt-6">
              <h3 className="font-editorial text-xl font-semibold text-ocean-950">Your Recent Support Requests</h3>
              {myTickets.map((t) => (
                <div key={t._id} className="rounded-2xl border border-ink-900/10 bg-sand-100/60 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-ocean-950">{t.ticketCode} · {t.subject}</span>
                    <span className="rounded-full bg-ocean-900 px-2.5 py-0.5 text-[10px] font-semibold text-ivory-50">{t.status}</span>
                  </div>
                  <p className="mt-1 text-ink-600">{t.message}</p>
                  {Array.isArray(t.replies) && t.replies.length > 0 && (
                    <div className="mt-2 space-y-1.5 border-t border-ink-900/10 pt-2">
                      {t.replies.map((r, idx) => (
                        <p key={r._id || idx} className="text-[11px] text-ink-700">
                          <strong className="text-ocean-950">{r.senderRole === 'admin' ? 'Concierge Admin' : r.senderName}:</strong> {r.message}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
