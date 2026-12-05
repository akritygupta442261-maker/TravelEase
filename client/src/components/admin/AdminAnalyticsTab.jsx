import { Activity, BarChart3, IndianRupee, MapPin, TrendingUp } from 'lucide-react';
import { StatCard, formatCurrency } from './AdminShared';

function BarRow({ label, sublabel, value, maxValue, rightLabel }) {
  const pct = maxValue > 0 ? Math.max(6, Math.round((value / maxValue) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="truncate font-semibold text-ocean-950">{label}</span>
        <span className="shrink-0 font-medium text-ocean-800">{rightLabel}</span>
      </div>
      {sublabel && <p className="text-[11px] text-ink-500">{sublabel}</p>}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-sand-200/80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-ocean-800 via-ocean-600 to-gold-400 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function AdminAnalyticsTab({ analytics }) {
  const popularDestinations = analytics?.popularDestinations || [];
  const mostViewedPackages = analytics?.mostViewedPackages || [];
  const bookingTrends = analytics?.bookingTrends || [];
  const bookingStatusBreakdown = analytics?.bookingStatusBreakdown || [];
  const paymentModeBreakdown = analytics?.paymentModeBreakdown || [];
  const revenueReport = analytics?.revenueReport || {
    totalBookings: 0,
    grossPaidRevenue: 0,
    totalDiscounts: 0,
    refundedAmount: 0,
    paidBookings: 0,
    averageOrderValue: 0,
  };
  const activitySummary = analytics?.activitySummary || [];

  const maxDestScore = Math.max(
    1,
    ...popularDestinations.map((d) => d.bookings * 5 + d.views * 2 + d.saves + d.rating)
  );
  const maxPkgScore = Math.max(
    1,
    ...mostViewedPackages.map((p) => p.views * 3 + p.bookings * 5 + p.rating)
  );
  const maxTrendRev = Math.max(1, ...bookingTrends.map((t) => t.revenue || t.bookings || 1));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-editorial text-3xl font-medium text-ocean-950">Reports &amp; Analytics</h2>
        <p className="mt-1 text-sm text-ink-500">Real-time database aggregations across popular destinations, package engagement, booking trends, revenue, and user activity.</p>
      </div>

      {/* Revenue Report KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross Paid Revenue"
          value={formatCurrency(revenueReport.grossPaidRevenue)}
          hint={`${revenueReport.paidBookings} settled booking(s)`}
          icon={IndianRupee}
          accent="gold"
        />
        <StatCard
          label="Average Order Value"
          value={formatCurrency(revenueReport.averageOrderValue)}
          hint="Across paid bookings"
          icon={TrendingUp}
          accent="teal"
        />
        <StatCard
          label="Coupon Discounts"
          value={formatCurrency(revenueReport.totalDiscounts)}
          hint="Promotional credits applied"
          icon={BarChart3}
          accent="gold"
        />
        <StatCard
          label="Refunded Total"
          value={formatCurrency(revenueReport.refundedAmount)}
          hint="Cancelled paid bookings"
          icon={Activity}
          accent="teal"
        />
      </div>

      <div className="grid gap-7 lg:grid-cols-2">
        {/* Popular Destinations */}
        <div className="min-w-0 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:p-7">
          <h3 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-ocean-950">
            <MapPin className="h-5 w-5 text-gold-600" /> Popular Destinations
          </h3>
          <div className="mt-5 space-y-4">
            {popularDestinations.length === 0 ? (
              <p className="text-sm text-ink-500">No destination metrics available yet.</p>
            ) : (
              popularDestinations.map((d) => {
                const score = d.bookings * 5 + d.views * 2 + d.saves + d.rating;
                return (
                  <BarRow
                    key={d._id}
                    label={`${d.name}, ${d.country}`}
                    sublabel={`${d.views} views · ${d.saves} wishlist saves · ${d.bookings} bookings · ★ ${d.rating}`}
                    value={score}
                    maxValue={maxDestScore}
                    rightLabel={formatCurrency(d.revenue)}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* Most Viewed Packages */}
        <div className="min-w-0 rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:p-7">
          <h3 className="flex items-center gap-2 font-editorial text-2xl font-semibold text-ocean-950">
            <BarChart3 className="h-5 w-5 text-gold-600" /> Most Viewed &amp; Booked Packages
          </h3>
          <div className="mt-5 space-y-4">
            {mostViewedPackages.length === 0 ? (
              <p className="text-sm text-ink-500">No package metrics available yet.</p>
            ) : (
              mostViewedPackages.map((p) => {
                const score = p.views * 3 + p.bookings * 5 + p.rating;
                return (
                  <BarRow
                    key={p._id}
                    label={p.title}
                    sublabel={`${p.views} views · ${p.bookings} bookings · ${p.destinationName}`}
                    value={score}
                    maxValue={maxPkgScore}
                    rightLabel={formatCurrency(p.revenue)}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Booking Trends + Breakdown */}
      <div className="grid gap-7 lg:grid-cols-12">
        <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card sm:p-7 lg:col-span-7">
          <h3 className="font-editorial text-2xl font-semibold text-ocean-950">Monthly Booking &amp; Revenue Trends</h3>
          {bookingTrends.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">Monthly trend bars appear as bookings are created.</p>
          ) : (
            <div className="mt-6 flex h-52 items-end gap-4 overflow-x-auto pb-2">
              {bookingTrends.map((item) => {
                const heightPct = Math.max(12, Math.round(((item.revenue || item.bookings) / maxTrendRev) * 100));
                return (
                  <div key={item.month} className="flex min-w-[68px] flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-semibold text-ocean-900">{formatCurrency(item.revenue)}</span>
                    <div className="flex h-36 w-full items-end justify-center rounded-2xl bg-sand-100/70 p-1.5">
                      <div
                        className="w-full rounded-xl bg-gradient-to-t from-ocean-900 via-ocean-700 to-gold-400 transition-all duration-500"
                        style={{ height: `${heightPct}%` }}
                        title={`${item.month}: ${item.bookings} bookings, ${formatCurrency(item.revenue)}`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-ink-600">
                      {item.month} ({item.bookings})
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card">
            <h3 className="font-editorial text-2xl font-semibold text-ocean-950">Revenue by Payment Mode</h3>
            {paymentModeBreakdown.length === 0 ? (
              <p className="mt-3 text-sm text-ink-500">No settled payments recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {paymentModeBreakdown.map((m) => (
                  <div key={m.mode} className="flex items-center justify-between rounded-2xl bg-sand-100/70 px-4 py-3 text-xs">
                    <span className="font-semibold text-ocean-950">{m.mode} ({m.count} payments)</span>
                    <span className="font-semibold text-ocean-900">{formatCurrency(m.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-6 shadow-card">
            <h3 className="font-editorial text-2xl font-semibold text-ocean-950">User Activity Summary</h3>
            {activitySummary.length === 0 && bookingStatusBreakdown.length === 0 ? (
              <p className="mt-3 text-sm text-ink-500">User activity counters appear as travelers browse and book.</p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                {activitySummary.map((a) => (
                  <div key={a.type} className="rounded-2xl bg-sand-100/70 px-3.5 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">{a.type.replace('_', ' ')}</p>
                    <p className="mt-0.5 font-editorial text-xl font-semibold text-ocean-950">{a.count}</p>
                  </div>
                ))}
                {bookingStatusBreakdown.map((b) => (
                  <div key={b.status} className="rounded-2xl bg-sand-100/70 px-3.5 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Bookings: {b.status}</p>
                    <p className="mt-0.5 font-editorial text-xl font-semibold text-ocean-950">{b.count}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
