import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  MapPin,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import QRCode from 'qrcode';
import { formatCurrency } from '../utils/formatters';

export function buildTicketVerificationUrl(booking) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const ticketId = booking?.ticketId || '';
  const ref = booking?.bookingCode || '';
  return `${origin}/verify-ticket/${encodeURIComponent(ticketId)}?ref=${encodeURIComponent(ref)}`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function downloadTicketAsPng(booking, qrValue) {
  const width = 1200;
  const height = 660;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Outer backdrop
  ctx.fillStyle = '#071D1A';
  ctx.fillRect(0, 0, width, height);

  // Subtle gold outer border
  ctx.strokeStyle = 'rgba(212, 175, 106, 0.55)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 24, 24, width - 48, height - 48, 28);
  ctx.stroke();

  // Main card split: Left ocean panel + Right ivory QR stub
  const stubX = 830;
  ctx.save();
  drawRoundedRect(ctx, 32, 32, width - 64, height - 64, 24);
  ctx.clip();

  // Left panel gradient
  const grad = ctx.createLinearGradient(32, 32, stubX, height - 32);
  grad.addColorStop(0, '#0B2B26');
  grad.addColorStop(1, '#123F38');
  ctx.fillStyle = grad;
  ctx.fillRect(32, 32, stubX - 32, height - 64);

  // Right ivory stub
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(stubX, 32, width - 32 - stubX, height - 64);

  // Dashed perforation line
  ctx.strokeStyle = 'rgba(11, 43, 38, 0.22)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(stubX, 48);
  ctx.lineTo(stubX, height - 48);
  ctx.stroke();
  ctx.setLineDash([]);

  // Header brand crest + TravelEase wordmark
  ctx.fillStyle = '#D4AF6A';
  ctx.beginPath();
  ctx.arc(82, 86, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0B2B26';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 82, 87);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FAF8F4';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('TravelEase', 118, 86);
  ctx.fillStyle = '#D4AF6A';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('DIGITAL TRAVEL PASS · VERIFIED E-TICKET', 118, 106);

  // Top-right status pill on dark side
  ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
  drawRoundedRect(ctx, 635, 62, 165, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#A7F3D0';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${String(booking.status || 'Confirmed').toUpperCase()} · PAID`, 717, 83);
  ctx.textAlign = 'left';

  // Package title & destination
  const packageTitle = booking.package?.title || booking.destinationName || 'Curated TravelEase Package';
  ctx.fillStyle = '#D4AF6A';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(String(booking.destinationName || '').toUpperCase(), 62, 165);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px Georgia, serif';
  const maxTitleWidth = 720;
  let titleText = packageTitle;
  if (ctx.measureText(titleText).width > maxTitleWidth) {
    while (titleText.length > 10 && ctx.measureText(`${titleText}...`).width > maxTitleWidth) {
      titleText = titleText.slice(0, -1);
    }
    titleText = `${titleText}...`;
  }
  ctx.fillText(titleText, 62, 208);

  // Divider
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(62, 236);
  ctx.lineTo(790, 236);
  ctx.stroke();

  // Ticket metadata grid (2 rows x 3 cols)
  const fields = [
    ['BOOKING REFERENCE', booking.bookingCode || '—'],
    ['TICKET ID', booking.ticketId || '—'],
    ['PASSENGER / LEAD GUEST', booking.leadContact?.name || 'TravelEase Guest'],
    ['DEPARTURE DATE', booking.departureDate || '—'],
    ['TRAVELERS', `${booking.travelersCount || 1} ${booking.travelersCount === 1 ? 'Traveler' : 'Travelers'}`],
    ['TOTAL PAID', formatCurrency(booking.pricing?.totalAmount || 0)],
  ];

  fields.forEach(([label, value], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const fx = 62 + col * 248;
    const fy = 280 + row * 98;

    ctx.fillStyle = 'rgba(212, 175, 106, 0.9)';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(label, fx, fy);

    ctx.fillStyle = '#FAF8F4';
    ctx.font = 'bold 20px sans-serif';
    let valStr = String(value);
    while (valStr.length > 4 && ctx.measureText(valStr).width > 228) {
      valStr = `${valStr.slice(0, -4)}...`;
    }
    ctx.fillText(valStr, fx, fy + 30);
  });

  // Footer payment / verification bar on left panel
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  drawRoundedRect(ctx, 62, 490, 728, 105, 16);
  ctx.fill();

  ctx.fillStyle = 'rgba(250, 248, 244, 0.72)';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('PAYMENT STATUS', 86, 524);
  ctx.fillText('BOOKING STATUS', 310, 524);
  ctx.fillText('TRANSACTION REF', 520, 524);

  ctx.fillStyle = '#A7F3D0';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(
    `${String(booking.paymentStatus || 'Paid').toUpperCase()} (${String(booking.paymentMode || 'Demo').toUpperCase()})`,
    86,
    555
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(String(booking.status || 'Confirmed').toUpperCase(), 310, 555);
  ctx.font = '14px monospace';
  ctx.fillText(String(booking.razorpayPaymentId || 'VERIFIED').slice(0, 24), 520, 555);

  // Right stub: QR code
  const qrDataUrl = await QRCode.toDataURL(qrValue, {
    width: 260,
    margin: 1,
    color: { dark: '#0B2B26', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });

  const qrImg = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  ctx.fillStyle = '#0B2B26';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCAN TO VERIFY', 998, 115);

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 878, 140, 240, 240, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(11, 43, 38, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.drawImage(qrImg, 893, 155, 210, 210);

  ctx.fillStyle = '#0B2B26';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(booking.ticketId || '', 998, 420);
  ctx.fillStyle = '#4B5563';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Ref: ${booking.bookingCode || ''}`, 998, 448);

  ctx.fillStyle = '#927035';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('VALID FOR TRAVEL CHECK-IN', 998, 520);
  ctx.fillStyle = '#6B7280';
  ctx.font = '11px sans-serif';
  ctx.fillText('Present this pass at departure', 998, 545);

  ctx.restore();

  const pngUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = pngUrl;
  link.download = `TravelEase-Ticket-${booking.bookingCode || 'PASS'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function DigitalTicketCard({ booking, compact = false }) {
  const [downloading, setDownloading] = useState(false);

  const isConfirmed =
    String(booking?.status || '').toUpperCase() === 'CONFIRMED' ||
    String(booking?.status || '').toUpperCase() === 'COMPLETED';
  const isPaid = String(booking?.paymentStatus || '').toUpperCase() === 'PAID';
  const isCancelled = String(booking?.status || '').toUpperCase() === 'CANCELLED';
  const isTicketEligible = isConfirmed && isPaid && !isCancelled && Boolean(booking?.ticketId);

  const qrValue = useMemo(() => {
    if (!isTicketEligible) return '';
    return buildTicketVerificationUrl(booking);
  }, [isTicketEligible, booking]);

  if (!booking) return null;

  if (isCancelled) {
    return (
      <div className="rounded-3xl border border-red-300 bg-red-50/90 p-6 text-red-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-red-700">
              Ticket Invalidated · Booking Cancelled
            </p>
            <h3 className="mt-1 font-editorial text-2xl font-semibold text-red-950">
              Digital Ticket Revoked ({booking.bookingCode})
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-red-800">
              This reservation has been cancelled. Any previously issued QR ticket is no longer valid for travel.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isTicketEligible) {
    return (
      <div className="rounded-3xl border border-amber-300 bg-amber-50/80 p-6 text-amber-950">
        <div className="flex items-start gap-3">
          <QrCode className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Ticket Pending Payment
            </p>
            <h3 className="mt-1 font-editorial text-2xl font-semibold">
              QR Travel Ticket Not Issued Yet
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              Your scannable digital ticket will be generated automatically once payment succeeds and your booking is confirmed.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const customerName = booking.leadContact?.name || booking.user?.name || 'TravelEase Guest';
  const packageTitle = booking.package?.title || booking.destinationName || 'Curated Package';
  const paymentModeLabel =
    String(booking.paymentMode || 'Demo').toUpperCase() === 'RAZORPAY' ? 'LIVE' : 'DEMO';

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      await downloadTicketAsPng(booking, qrValue);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-gold-400/40 bg-ocean-950 text-ivory-100 shadow-editorial">
      <div className="grid lg:grid-cols-12">
        {/* Left Main Pass */}
        <div className={`${compact ? 'p-6' : 'p-7 sm:p-8'} flex flex-col justify-between lg:col-span-8`}>
          <div>
            {/* Top Brand Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-ocean-950 shadow-sm">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-editorial text-2xl font-semibold tracking-wide text-white">
                    TravelEase
                  </span>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                    Digital Travel Ticket · Verified Pass
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {booking.status} · {booking.paymentStatus}
              </span>
            </div>

            {/* Destination & Package */}
            <div className="mt-5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                <MapPin className="h-3.5 w-3.5" /> {booking.destinationName}
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-medium text-white">
                {packageTitle}
              </h2>
            </div>

            {/* Ticket Details Grid */}
            <div className="mt-6 grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 text-xs sm:grid-cols-2 md:grid-cols-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-300/90">
                  Booking Reference
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-white">{booking.bookingCode}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-300/90">
                  Ticket ID
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-gold-300">{booking.ticketId}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-300/90">
                  Customer Name
                </p>
                <p className="mt-1 text-sm font-semibold text-white">{customerName}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-300/90">
                  Departure Date
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Calendar className="h-3.5 w-3.5 text-gold-300" />
                  {booking.departureDate}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-300/90">
                  Travelers
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Users className="h-3.5 w-3.5 text-gold-300" />
                  {booking.travelersCount} {booking.travelersCount === 1 ? 'Traveler' : 'Travelers'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-300/90">
                  Total Paid Amount
                </p>
                <p className="mt-1 font-editorial text-xl font-semibold text-gold-300">
                  {formatCurrency(booking.pricing?.totalAmount || 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-ivory-200/80">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-300" />
                Payment: <strong className="text-white">{booking.paymentStatus}</strong> ({paymentModeLabel})
              </span>
              <span>·</span>
              <span>
                Status: <strong className="text-white">{booking.status}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Link
                to={`/verify-ticket/${encodeURIComponent(booking.ticketId)}?ref=${encodeURIComponent(booking.bookingCode)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-ivory-100 transition hover:border-gold-400 hover:text-gold-300"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Verify Ticket
              </Link>
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-5 py-2 text-[11px] font-semibold uppercase tracking-wider text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {downloading ? 'Preparing PNG...' : 'Download Ticket (PNG)'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Stub with Scannable QR */}
        <div className="flex flex-col items-center justify-center border-t border-dashed border-gold-400/30 bg-ivory-50 p-6 text-center text-ocean-950 lg:col-span-4 lg:border-l lg:border-t-0">
          <span className="rounded-full bg-ocean-900/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-ocean-900">
            Scan QR to Verify
          </span>
          <div className="mt-3 rounded-2xl border border-ink-900/15 bg-white p-3.5 shadow-sm">
            <QRCodeSVG
              value={qrValue}
              size={168}
              bgColor="#FFFFFF"
              fgColor="#0B2B26"
              level="M"
              title={`TravelEase Ticket QR ${booking.ticketId}`}
            />
          </div>
          <p className="mt-3 font-mono text-xs font-bold text-ocean-950">{booking.ticketId}</p>
          <p className="mt-1 text-[11px] text-ink-500">
            Ref: <span className="font-mono font-semibold">{booking.bookingCode}</span>
          </p>
          <p className="mt-2 max-w-[200px] text-[10px] leading-relaxed text-ink-500">
            Encodes safe ticket verification URL only. No personal credentials stored.
          </p>
        </div>
      </div>
    </div>
  );
}
