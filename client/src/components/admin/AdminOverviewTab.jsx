import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  MapPin,
  PieChart,
  Shield,
  Star,
  TrendingUp,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import {
  BookingStatusDonutChart,
  BookingTrendsBarChart,
  PaymentAnalyticsChart,
  PopularDestinationsBarChart,
  RevenueLineChart,
} from './AdminCharts';
import {
  SkeletonCard,
  StatCard,
  StatusBadge,
  formatAdminDate,
  formatAdminDateTime,
  formatCurrency,
} from './AdminShared';

const DATE_RANGES = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '3m', label: 'Last 3 Months' },
  { id: 'year', label: 'This Year' },
];

export default function AdminOverviewTab({
  overview,
  range = 'year',
  onRangeChange,
  loadingRange = false,
  onNavigateTab,
}) {
  const stats = overview?.stats || {};
  const comparisons = stats.comparisons || {};
  const monthlyTrends = overview?.monthlyTrends || [];
  const statusDistribution = overview?.statusDistribution || [];
  const popularDestinationsRanked = overview?.popularDestinationsRanked || [];
  const recentBookings = overview?.recentBookings || [];
  const recentTransactions = overview?.recentTransactions || [];
  const latestReviews = overview?.latestReviews || [];
  const recentAdminActivities = overview?.recentAdminActivities || [];

  const kpiCards = [
    {
      label: 'Total Revenue (₹)',
      value: formatCurrency(stats.totalRevenue ?? 0),
      hint: stats.demoRevenueVolume > 0
        ? `Excludes demo (${formatCurrency(stats.demoRevenueVolume)} demo)`
        : 'Live gateway collections only (excludes demo)',
      icon: IndianRupee,
      accent: 'gold',
      changePct: comparisons.revenueChangePct,
    },
    {
      label: 'Total Bookings',
      value: stats.totalBookings ?? 0,
      hint: `${stats.confirmedBookings ?? 0} confirmed · ${stats.completedBookings ?? 0} completed`,
      icon: CalendarCheck,
      accent: 'teal',
      changePct: comparisons.bookingsChangePct,
    },
    {
      label: 'Total Users',
      value: stats.totalUsers ?? 0,
      hint: `${stats.activeUsers ?? 0} active accounts`,
      icon: Users,
      accent: 'teal',
      changePct: comparisons.usersChangePct,
    },
    {
      label: 'Active Packages',
      value: stats.activePackages ?? stats.totalPackages ?? 0,
      hint: `Out of ${stats.totalPackages ?? 0} packages`,
      icon: Briefcase,
      accent: 'gold',
      changePct: null,
    },
    {
      label: 'Pending Bookings',
      value: stats.pendingBookings ?? 0,
      hint: 'Awaiting payment or approval',
      icon: Clock,
      accent: 'gold',
      changePct: comparisons.pendingChangePct,
    },
    {
      label: 'Cancelled Bookings',
      value: stats.cancelledBookings ?? 0,
      hint: `${stats.pendingSupportTickets ?? 0} open support tickets`,
      icon: XCircle,
      accent: 'teal',
      changePct: comparisons.cancelledChangePct,
    },
    {
      label: 'Successful Payments',
      value: stats.successfulPayments ?? 0,
      hint: 'Paid transactions (live & demo)',
      icon: CheckCircle2,
      accent: 'gold',
      changePct: null,
    },
    {
      label: 'Blocked Users',
      value: stats.blockedUsers ?? 0,
      hint: 'Suspended / blocked accounts',
      icon: UserX,
      accent: 'teal',
      changePct: null,
    },
  ];

  return (
    <div className="space-y-7">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-gold-400/20 bg-ocean-900/65 px-5 py-3.5 shadow-card">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
          Analytics Period
        </span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Analytics date range filter">
          {DATE_RANGES.map((r) => {
            const active = range === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onRangeChange?.(r.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-gold-400 text-ocean-950 shadow-sm'
                    : 'border border-white/15 bg-ocean-950/60 text-ivory-100/80 hover:border-gold-400/40 hover:text-gold-300'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 8 KPI Statistics Cards */}
      {loadingRange ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((card) => (
            <StatCard key={card.label} {...card} />
          ))}
        </div>
      )}

      {/* A. Monthly Revenue Graph + B. Booking Trends */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card xl:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-white">
                <TrendingUp className="h-5 w-5 text-gold-300" /> Monthly Revenue Graph
              </h2>
              <p className="text-xs text-ivory-200/65">Net collected revenue in INR (₹) over time</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('payments')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              Payments <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <RevenueLineChart data={monthlyTrends} loading={loadingRange} />
        </div>

        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card xl:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-white">
                <BarChart3 className="h-5 w-5 text-gold-300" /> Booking Trends
              </h2>
              <p className="text-xs text-ivory-200/65">Confirmed, pending, completed &amp; cancelled</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('bookings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              Bookings <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <BookingTrendsBarChart data={monthlyTrends} loading={loadingRange} />
        </div>
      </div>

      {/* C. Booking Status Distribution + D. Popular Destinations + E. Payment Analytics */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card lg:col-span-4">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-white">
              <PieChart className="h-5 w-5 text-gold-300" /> Booking Status Distribution
            </h2>
            <p className="text-xs text-ivory-200/65">Percentage share per lifecycle status</p>
          </div>
          <BookingStatusDonutChart data={statusDistribution} loading={loadingRange} />
        </div>

        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-white">
                <MapPin className="h-5 w-5 text-gold-300" /> Popular Destinations
              </h2>
              <p className="text-xs text-ivory-200/65">Ranked by actual booking volume</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('destinations')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              Atlas <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <PopularDestinationsBarChart data={popularDestinationsRanked} loading={loadingRange} />
        </div>

        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-white">
                <CreditCard className="h-5 w-5 text-gold-300" /> Payment Analytics
              </h2>
              <p className="text-xs text-ivory-200/65">Successful, pending &amp; failed transactions</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('payments')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              Details <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <PaymentAnalyticsChart data={monthlyTrends} loading={loadingRange} />
        </div>
      </div>

      {/* Bottom Recent Activity Sections */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Recent Bookings Table */}
        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card xl:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-white">Recent Bookings</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('bookings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              Manage All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentBookings.length === 0 ? (
            <p className="mt-4 text-xs text-ivory-200/60">No bookings recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-semibold uppercase tracking-wider text-ivory-200/55">
                    <th className="py-2.5 pr-3">Booking ID</th>
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3">Package</th>
                    <th className="py-2.5 pr-3">Amount</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {recentBookings.map((b) => (
                    <tr key={b._id} className="hover:bg-white/5">
                      <td className="py-3 pr-3 font-mono font-semibold text-gold-300">{b.bookingCode}</td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-white">{b.leadContact?.name || b.user?.name || 'Guest'}</p>
                        <p className="text-[11px] text-ivory-200/60">{formatAdminDate(b.createdAt)}</p>
                      </td>
                      <td className="py-3 pr-3 text-ivory-100/85">{b.package?.title || b.destinationName}</td>
                      <td className="py-3 pr-3 font-semibold text-white">{formatCurrency(b.pricing?.totalAmount || 0)}</td>
                      <td className="py-3"><StatusBadge label={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-white">Recent Transactions</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('payments')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              View Ledger <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="mt-4 text-xs text-ivory-200/60">No payment transactions recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {recentTransactions.map((tx) => (
                <div
                  key={tx._id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-ocean-950/55 px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{tx.customerName}</p>
                    <p className="truncate font-mono text-[11px] text-ivory-200/60">
                      {tx.bookingCode} · {tx.paymentMode}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold text-gold-300">{formatCurrency(tx.amount)}</p>
                    <StatusBadge label={tx.paymentStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Latest Customer Reviews */}
        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-white">
              <Star className="h-4 w-4 text-gold-300" /> Latest Customer Reviews
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('reviews')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              Moderate <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {latestReviews.length === 0 ? (
              <p className="text-xs text-ivory-200/60">No customer reviews submitted yet.</p>
            ) : (
              latestReviews.map((rev) => {
                const status = rev.verificationStatus || (rev.isVerified ? 'Verified' : 'Pending');
                return (
                  <div
                    key={rev._id}
                    className="rounded-2xl border border-white/10 bg-ocean-950/55 px-4 py-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {rev.authorName} · ★ {rev.rating}
                      </span>
                      <StatusBadge label={status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-ivory-200/75">{rev.comment}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Admin Activities */}
        <div className="min-w-0 rounded-3xl border border-white/10 bg-ocean-900/75 p-6 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-white">
              <Shield className="h-4 w-4 text-gold-300" /> Recent Admin Activities
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('activities')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline"
            >
              Audit Log <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {recentAdminActivities.length === 0 ? (
              <p className="text-xs text-ivory-200/60">
                Administrative changes (packages, bookings, reviews, users) appear here automatically.
              </p>
            ) : (
              recentAdminActivities.map((act, idx) => (
                <div
                  key={act._id || idx}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-ocean-950/55 px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">
                      {act.targetName || String(act.type || '').replaceAll('_', ' ')}
                    </p>
                    <p className="text-[11px] text-ivory-200/65">
                      {act.user?.name || act.userName || 'Admin'}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-gold-300">
                    {formatAdminDateTime(act.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
