import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { StatCard, StatusBadge, formatAdminDate, formatCurrency } from './AdminShared';

export default function AdminOverviewTab({ overview, onNavigateTab }) {
  const stats = overview?.stats || {};

  const kpiCards = [
    { label: 'Total Users', value: stats.totalUsers ?? 0, hint: 'Registered accounts', icon: Users, accent: 'teal' },
    { label: 'Active Users', value: stats.activeUsers ?? 0, hint: 'Enabled accounts', icon: UserCheck, accent: 'teal' },
    { label: 'Total Destinations', value: stats.totalDestinations ?? 0, hint: 'Published destinations', icon: MapPin, accent: 'gold' },
    { label: 'Total Packages', value: stats.totalPackages ?? 0, hint: 'Curated itineraries', icon: Briefcase, accent: 'gold' },
    { label: 'Total Bookings', value: stats.totalBookings ?? 0, hint: `${stats.confirmedBookings ?? 0} confirmed · ${stats.completedBookings ?? 0} completed`, icon: CalendarCheck, accent: 'teal' },
    { label: 'Pending Bookings', value: stats.pendingBookings ?? 0, hint: 'Awaiting payment or review', icon: Clock, accent: 'gold' },
    { label: 'Successful Payments', value: stats.successfulPayments ?? 0, hint: `${stats.refundedPayments ?? 0} refunded · ${stats.failedPayments ?? 0} failed`, icon: CheckCircle2, accent: 'teal' },
    { label: 'Total Revenue', value: formatCurrency(stats.totalRevenue ?? 0), hint: 'Net paid non-cancelled', icon: IndianRupee, accent: 'gold' },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <div className="grid gap-7 lg:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Popular Destinations</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('destinations')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-800 hover:text-gold-600"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {(overview?.popularDestinations || []).length === 0 ? (
              <p className="text-sm text-ink-500">No destinations found in database.</p>
            ) : (
              overview.popularDestinations.map((d) => (
                <div key={d._id} className="flex items-center justify-between rounded-2xl bg-sand-100/70 px-4 py-3 text-sm">
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-semibold text-ocean-950">
                      {d.name}, {d.country}
                    </p>
                    <p className="text-xs text-ink-500">
                      From {formatCurrency(d.startingPrice)} · {d.reviewCount || 0} reviews
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ocean-900">
                    <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                    {d.rating}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="min-w-0 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Popular Packages</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-800 hover:text-gold-600"
            >
              Analytics <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {(overview?.popularPackages || []).length === 0 ? (
              <p className="text-sm text-ink-500">No packages found in database.</p>
            ) : (
              overview.popularPackages.map((p) => (
                <div key={p._id} className="flex items-center justify-between rounded-2xl bg-sand-100/70 px-4 py-3 text-sm">
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-semibold text-ocean-950">{p.title}</p>
                    <p className="text-xs text-ink-500">
                      {p.destinationName} · {formatCurrency(p.price)}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ocean-900">
                    <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                    {p.rating}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="min-w-0 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:p-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-ocean-950">Recent Bookings</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-800 hover:text-gold-600"
          >
            Booking Trends <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {(overview?.recentBookings || []).length === 0 ? (
          <p className="mt-4 text-sm text-ink-500">No bookings recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-900/10 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                  <th className="py-3 pr-4">Booking Code</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Package</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/10">
                {overview.recentBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-sand-100/40">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-ocean-900">{b.bookingCode}</td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-ocean-950">{b.leadContact?.name || b.user?.name || 'Guest'}</p>
                      <p className="text-xs text-ink-500">{formatAdminDate(b.createdAt)}</p>
                    </td>
                    <td className="py-3 pr-4 text-ink-700">{b.package?.title || b.destinationName}</td>
                    <td className="py-3 pr-4 font-semibold text-ocean-950">{formatCurrency(b.pricing?.totalAmount || 0)}</td>
                    <td className="py-3 pr-4"><StatusBadge label={b.status} /></td>
                    <td className="py-3"><StatusBadge label={b.paymentStatus || 'Pending'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
