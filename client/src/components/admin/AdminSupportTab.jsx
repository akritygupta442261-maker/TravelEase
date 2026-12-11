import { useMemo, useState } from 'react';
import { LifeBuoy, MessageSquare, Search, Send } from 'lucide-react';
import Modal from '../Modal';
import {
  EmptyState,
  PaginationBar,
  StatusBadge,
  formatAdminDateTime,
} from './AdminShared';

const PAGE_SIZE = 8;

export default function AdminSupportTab({ tickets = [], onUpdateStatus, onReply }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);

  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      const hay = `${t.ticketCode || ''} ${t.name || ''} ${t.email || ''} ${t.subject || ''} ${
        t.message || ''
      } ${t.bookingCode || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [tickets, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openTicket = (t) => {
    setActiveTicket(t);
    setNextStatus(t.status === 'Open' ? 'In Progress' : t.status);
    setReplyText('');
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setBusy(true);
    try {
      const updated = await onReply(activeTicket._id, {
        message: replyText.trim(),
        status: nextStatus,
      });
      if (updated) setActiveTicket(updated);
      setReplyText('');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    setBusy(true);
    try {
      const updated = await onUpdateStatus(ticketId, status);
      if (updated && activeTicket?._id === ticketId) {
        setActiveTicket(updated);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2.5 font-editorial text-3xl font-medium text-ocean-950">
          <LifeBuoy className="h-6 w-6 text-gold-600" /> Customer Support ({filtered.length})
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Manage customer queries, complaints, ticket status workflows, and concierge conversation threads.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-3xl border border-ink-900/10 bg-ivory-50 p-4 shadow-card sm:grid-cols-12">
        <div className="flex items-center gap-2.5 rounded-2xl bg-sand-100/80 px-4 py-2.5 sm:col-span-8">
          <Search className="h-4 w-4 shrink-0 text-ocean-800" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by ticket code, customer name, email, or subject..."
            aria-label="Search support tickets"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter support tickets by status"
          className="rounded-2xl border border-ink-900/10 bg-sand-100/80 px-3.5 py-2.5 text-xs font-semibold text-ocean-950 sm:col-span-4"
        >
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {paged.length === 0 ? (
        <EmptyState
          title="No support tickets found"
          description="Customer queries submitted from Concierge Support will appear here."
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {paged.map((t) => (
              <div
                key={t._id}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-ink-900/10 bg-ivory-50 p-5 shadow-card sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-ocean-950">{t.ticketCode}</span>
                    <StatusBadge label={t.status} />
                    {t.bookingCode && (
                      <span className="rounded-full bg-sand-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ocean-900">
                        Ref: {t.bookingCode}
                      </span>
                    )}
                    <span className="text-[11px] text-ink-400">Submitted {formatAdminDateTime(t.createdAt)}</span>
                  </div>
                  <h3 className="font-editorial text-xl font-semibold text-ocean-950">{t.subject}</h3>
                  <p className="line-clamp-2 text-xs text-ink-600">{t.message}</p>
                  <p className="text-[11px] text-ink-500">
                    From <strong>{t.name}</strong> ({t.email}) · {(t.replies || []).length} replies
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <select
                    value={t.status}
                    disabled={busy}
                    onChange={(e) => handleStatusChange(t._id, e.target.value)}
                    aria-label={`Change status for ${t.ticketCode}`}
                    className="rounded-xl border border-ink-900/15 bg-ivory-100 px-3 py-1.5 text-xs font-semibold text-ocean-950"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openTicket(t)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ocean-900 px-4 py-2 text-xs font-semibold text-ivory-50 hover:bg-ocean-800"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Reply &amp; Thread
                  </button>
                </div>
              </div>
            ))}
          </div>

          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Support Thread & Reply Modal */}
      <Modal
        isOpen={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        subtitle={activeTicket ? `${activeTicket.ticketCode} · ${activeTicket.email}` : ''}
        title={activeTicket?.subject || 'Support Request'}
      >
        {activeTicket && (
          <div className="space-y-4 text-xs text-ink-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge label={activeTicket.status} />
                <span className="text-ink-500">Customer: {activeTicket.name}</span>
              </div>
              <span className="text-[11px] text-ink-400">
                {formatAdminDateTime(activeTicket.createdAt)}
              </span>
            </div>

            <div className="rounded-2xl border border-ink-900/10 bg-sand-100/70 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                Initial Customer Inquiry
              </p>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ocean-950">
                {activeTicket.message}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                Conversation History ({(activeTicket.replies || []).length})
              </p>
              {(activeTicket.replies || []).length === 0 ? (
                <p className="rounded-2xl bg-ivory-50 p-3.5 text-ink-500">No replies yet.</p>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {activeTicket.replies.map((rep, i) => {
                    const isAdminReply = rep.senderRole === 'admin';
                    return (
                      <div
                        key={rep._id || i}
                        className={`rounded-2xl p-3.5 ${
                          isAdminReply
                            ? 'border border-gold-400/35 bg-ocean-950 text-ivory-100'
                            : 'border border-ink-900/10 bg-ivory-50 text-ink-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className={`font-semibold uppercase ${isAdminReply ? 'text-gold-300' : 'text-ocean-900'}`}>
                            {isAdminReply ? `Admin · ${rep.senderName}` : `Customer · ${rep.senderName}`}
                          </span>
                          <span className={isAdminReply ? 'text-ivory-200/70' : 'text-ink-400'}>
                            {formatAdminDateTime(rep.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed">{rep.message}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form onSubmit={handleSendReply} className="space-y-3 border-t border-ink-900/10 pt-3">
              <div className="flex items-center justify-between gap-2">
                <label className="font-semibold text-ocean-900">Admin Response</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  aria-label="Set ticket status on reply"
                  className="rounded-xl border border-ink-900/15 bg-ivory-50 px-3 py-1.5 text-xs font-semibold text-ocean-950"
                >
                  <option value="Open">Keep Open</option>
                  <option value="In Progress">Mark In Progress</option>
                  <option value="Resolved">Mark Resolved</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                minLength={2}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a helpful response to the traveler..."
                className="w-full rounded-2xl border border-ink-900/15 bg-ivory-50 p-3 text-sm focus:border-ocean-800 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTicket(null)}
                  className="rounded-full border border-ink-900/15 px-5 py-2 text-xs font-semibold text-ink-700"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ocean-900 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-ivory-50 hover:bg-ocean-800 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {busy ? 'Sending...' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
