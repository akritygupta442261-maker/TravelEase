import { useState } from 'react';
import { formatCurrency } from './AdminShared';

function ChartEmptyState({ message }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-white/15 bg-ocean-950/35 px-4 text-center text-xs text-ivory-200/60">
      {message}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="h-56 animate-pulse rounded-2xl border border-white/10 bg-ocean-950/40 p-4">
      <div className="flex h-full items-end gap-3">
        {[40, 68, 52, 85, 62, 74].map((h, i) => (
          <div key={i} className="flex-1 rounded-xl bg-white/10" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* A. MONTHLY REVENUE LINE CHART                                              */
/* -------------------------------------------------------------------------- */
export function RevenueLineChart({ data = [], loading = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (loading) return <ChartSkeleton />;
  if (!data.length) {
    return <ChartEmptyState message="No revenue records found in the selected period." />;
  }

  const width = 560;
  const height = 220;
  const padL = 56;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const maxVal = Math.max(1000, ...data.map((d) => d.revenue || 0));

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? padL + innerW / 2 : padL + (idx / (data.length - 1)) * innerW;
    const y = padT + innerH - ((d.revenue || 0) / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: Math.round(maxVal * t),
    y: padT + innerH - t * innerH,
  }));

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full overflow-visible" role="img" aria-label="Monthly revenue line chart">
        <defs>
          <linearGradient id="te-rev-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d4b475" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#d4b475" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              y1={tick.y}
              x2={width - padR}
              y2={tick.y}
              stroke="rgba(250,247,242,0.1)"
              strokeDasharray="3 4"
            />
            <text
              x={padL - 8}
              y={tick.y + 3}
              textAnchor="end"
              className="fill-ivory-200/60 text-[10px]"
            >
              {tick.val >= 100000
                ? `₹${(tick.val / 100000).toFixed(1)}L`
                : tick.val >= 1000
                ? `₹${Math.round(tick.val / 1000)}k`
                : `₹${tick.val}`}
            </text>
          </g>
        ))}

        {points.length > 1 && <path d={areaPath} fill="url(#te-rev-grad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#d4b475" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={p.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 6 : 4}
                fill={isHovered ? '#faf7f2' : '#d4b475'}
                stroke="#061815"
                strokeWidth="2"
              />
              {(points.length <= 10 || idx % Math.ceil(points.length / 7) === 0 || idx === points.length - 1) && (
                <text
                  x={p.x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-ivory-200/65 text-[10px]"
                >
                  {p.label.length > 7 ? p.label.slice(5) : p.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-xl border border-gold-400/40 bg-ocean-950/95 px-3 py-2 text-xs text-ivory-50 shadow-glass"
          style={{
            left: `${Math.min(72, Math.max(8, (activePoint.x / width) * 100))}%`,
          }}
        >
          <p className="font-semibold text-gold-300">{activePoint.label}</p>
          <p className="font-mono text-white">{formatCurrency(activePoint.revenue)}</p>
          <p className="text-[10px] text-ivory-200/70">{activePoint.bookings} bookings</p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* B. BOOKING TRENDS GROUPED BAR CHART                                        */
/* -------------------------------------------------------------------------- */
export function BookingTrendsBarChart({ data = [], loading = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (loading) return <ChartSkeleton />;
  if (!data.length) {
    return <ChartEmptyState message="No booking trend data available for this range." />;
  }

  const maxCount = Math.max(
    1,
    ...data.flatMap((d) => [d.confirmed || 0, d.pending || 0, d.completed || 0, d.cancelled || 0])
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-[11px] text-ivory-200/80">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Pending
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-teal-300" /> Completed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> Cancelled
        </span>
      </div>

      <div className="relative flex h-48 items-end gap-2.5 overflow-x-auto pb-2 pt-4">
        {data.map((d, idx) => {
          const bars = [
            { key: 'confirmed', val: d.confirmed || 0, color: 'bg-emerald-400' },
            { key: 'pending', val: d.pending || 0, color: 'bg-amber-400' },
            { key: 'completed', val: d.completed || 0, color: 'bg-teal-300' },
            { key: 'cancelled', val: d.cancelled || 0, color: 'bg-rose-400' },
          ];
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group relative flex min-w-[54px] flex-1 flex-col items-center gap-2"
            >
              {isHovered && (
                <div className="pointer-events-none absolute -top-2 z-20 whitespace-nowrap rounded-xl border border-gold-400/40 bg-ocean-950 px-2.5 py-1.5 text-[10px] text-ivory-50 shadow-glass">
                  <p className="font-semibold text-gold-300">{d.label}</p>
                  <p>Confirmed: {d.confirmed || 0} · Pending: {d.pending || 0}</p>
                  <p>Completed: {d.completed || 0} · Cancelled: {d.cancelled || 0}</p>
                </div>
              )}
              <div className="flex h-36 w-full items-end justify-center gap-1 rounded-2xl bg-ocean-950/50 px-1.5 py-2 transition group-hover:bg-ocean-950/80">
                {bars.map((b) => {
                  const pct = b.val > 0 ? Math.max(10, Math.round((b.val / maxCount) * 100)) : 4;
                  return (
                    <div
                      key={b.key}
                      className={`w-2 rounded-t-md transition-all duration-300 ${b.color} ${
                        b.val === 0 ? 'opacity-20' : 'opacity-90'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] font-medium text-ivory-200/70">
                {d.label.length > 7 ? d.label.slice(5) : d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* C. BOOKING STATUS DISTRIBUTION DONUT CHART                                 */
/* -------------------------------------------------------------------------- */
const DONUT_COLORS = {
  Confirmed: '#34d399',
  Pending: '#fbbf24',
  Completed: '#5eead4',
  Cancelled: '#fb7185',
};

export function BookingStatusDonutChart({ data = [], loading = false }) {
  const [hovered, setHovered] = useState(null);

  if (loading) return <ChartSkeleton />;

  const total = data.reduce((sum, item) => sum + (item.count || 0), 0);
  if (!total) {
    return <ChartEmptyState message="No bookings available to chart status distribution." />;
  }

  const size = 176;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const segments = data.map((item) => {
    const fraction = item.count / total;
    const dash = fraction * circumference;
    const offset = -cumulative * circumference;
    cumulative += fraction;
    return {
      ...item,
      dash,
      offset,
      color: DONUT_COLORS[item.status] || '#d4b475',
    };
  });

  const activeItem = hovered || segments[0];

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
      <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" role="img" aria-label="Booking status distribution donut chart">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) =>
            seg.count > 0 ? (
              <circle
                key={seg.status}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hovered?.status === seg.status ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${seg.dash} ${circumference}`}
                strokeDashoffset={seg.offset}
                onMouseEnter={() => setHovered(seg)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer transition-all duration-200"
              />
            ) : null
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-editorial text-3xl font-semibold text-white">
            {hovered ? `${hovered.percentage}%` : total}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gold-300">
            {hovered ? hovered.status : 'Bookings'}
          </span>
        </div>
      </div>

      <div className="w-full space-y-2.5">
        {segments.map((seg) => (
          <div
            key={seg.status}
            onMouseEnter={() => setHovered(seg)}
            onMouseLeave={() => setHovered(null)}
            className={`flex cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2 text-xs transition ${
              activeItem?.status === seg.status && hovered
                ? 'border-gold-400/50 bg-ocean-950/80'
                : 'border-white/10 bg-ocean-950/45'
            }`}
          >
            <div className="min-w-0 flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="truncate font-medium text-ivory-100">{seg.status}</span>
            </div>
            <div className="shrink-0 whitespace-nowrap pl-2 text-right">
              <span className="font-semibold text-white">{seg.count}</span>
              <span className="ml-1.5 text-gold-300">({seg.percentage}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* D. POPULAR DESTINATIONS HORIZONTAL BAR CHART                               */
/* -------------------------------------------------------------------------- */
export function PopularDestinationsBarChart({ data = [], loading = false }) {
  if (loading) return <ChartSkeleton />;
  if (!data.length) {
    return <ChartEmptyState message="No destination booking activity recorded in this range." />;
  }

  const maxBookings = Math.max(1, ...data.map((d) => d.bookings || 0));

  return (
    <div className="space-y-3.5">
      {data.map((dest) => {
        const pct = Math.max(8, Math.round(((dest.bookings || 0) / maxBookings) * 100));
        return (
          <div key={dest.name} className="group space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-ivory-100">{dest.name}</span>
              <span className="shrink-0 text-gold-300">
                <strong>{dest.bookings}</strong> bookings · {formatCurrency(dest.revenue || 0)}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-ocean-950/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 via-gold-400 to-gold-300 transition-all duration-500 group-hover:brightness-110"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* E. PAYMENT ANALYTICS BAR CHART (SUCCESSFUL vs PENDING vs FAILED)           */
/* -------------------------------------------------------------------------- */
export function PaymentAnalyticsChart({ data = [], loading = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (loading) return <ChartSkeleton />;
  if (!data.length) {
    return <ChartEmptyState message="No payment transactions recorded in this date window." />;
  }

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.successfulPayments || 0, d.pendingPayments || 0, d.failedPayments || 0])
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-[11px] text-ivory-200/80">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Successful
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold-400" /> Pending
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> Failed
        </span>
      </div>

      <div className="relative flex h-48 items-end gap-3 overflow-x-auto pb-2 pt-4">
        {data.map((d, idx) => {
          const cols = [
            { key: 'succ', val: d.successfulPayments || 0, color: 'bg-emerald-400' },
            { key: 'pend', val: d.pendingPayments || 0, color: 'bg-gold-400' },
            { key: 'fail', val: d.failedPayments || 0, color: 'bg-rose-400' },
          ];
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group relative flex min-w-[54px] flex-1 flex-col items-center gap-2"
            >
              {isHovered && (
                <div className="pointer-events-none absolute -top-2 z-20 whitespace-nowrap rounded-xl border border-gold-400/40 bg-ocean-950 px-2.5 py-1.5 text-[10px] text-ivory-50 shadow-glass">
                  <p className="font-semibold text-gold-300">{d.label}</p>
                  <p>
                    Paid: {d.successfulPayments || 0} · Pending: {d.pendingPayments || 0} · Failed:{' '}
                    {d.failedPayments || 0}
                  </p>
                </div>
              )}
              <div className="flex h-36 w-full items-end justify-center gap-1.5 rounded-2xl bg-ocean-950/50 px-2 py-2 transition group-hover:bg-ocean-950/80">
                {cols.map((c) => {
                  const pct = c.val > 0 ? Math.max(10, Math.round((c.val / maxVal) * 100)) : 4;
                  return (
                    <div
                      key={c.key}
                      className={`w-2.5 rounded-t-md transition-all duration-300 ${c.color} ${
                        c.val === 0 ? 'opacity-20' : 'opacity-90'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] font-medium text-ivory-200/70">
                {d.label.length > 7 ? d.label.slice(5) : d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
