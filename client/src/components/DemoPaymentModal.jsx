import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, CreditCard, Lock, QrCode, ShieldCheck, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Modal from './Modal';
import { formatCurrency } from '../utils/formatters';

export default function DemoPaymentModal({
  isOpen,
  onClose,
  booking,
  order,
  processing = false,
  onSimulateOutcome,
}) {
  const [method, setMethod] = useState('Demo QR');
  const [sampleCardName, setSampleCardName] = useState('TravelEase Demo Traveler');
  const [sampleCardExpiry, setSampleCardExpiry] = useState('12/28');
  const [sampleCardCvv, setSampleCardCvv] = useState('123');
  const [pendingAction, setPendingAction] = useState(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setMethod('Demo QR');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !processing) {
      submitLockRef.current = false;
      setPendingAction(null);
    }
  }, [isOpen, processing]);

  const demoPaymentQrPayload = useMemo(
    () =>
      `TRAVELEASE-DEMO-PAYMENT|BOOKING:${booking?.bookingCode || 'TE-DEMO'}|ORDER:${order?.orderId || 'DEMO'}|AMOUNT:INR ${booking?.pricing?.totalAmount || 0}|MODE:DEMO_SIMULATION_ONLY|NO_REAL_CHARGE`,
    [booking?.bookingCode, booking?.pricing?.totalAmount, order?.orderId]
  );

  if (!booking) return null;

  const triggerOutcome = (outcome) => {
    if (processing || submitLockRef.current) return;
    submitLockRef.current = true;
    setPendingAction(outcome);
    onSimulateOutcome({ method, outcome });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      disableClose={processing}
      subtitle="DEMO PAYMENT · Simulated Test Gateway"
      title="Complete Demo Payment"
    >
      <div className="space-y-4 text-sm text-ink-700">
        {/* Prominent DEMO badge & disclaimer */}
        <div className="rounded-2xl border border-gold-500/45 bg-sand-100 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ocean-900">
              <ShieldCheck className="h-4 w-4 text-gold-600" />
              DEMO PAYMENT — No Real Money Deducted
            </p>
            <span className="rounded-full bg-ocean-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-300">
              SIMULATED DEMO
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
            This simulated gateway lets you test payments without Razorpay keys or real funds. Neither Demo QR nor Demo Card deducts real money.
          </p>
        </div>

        {order?.priceChanged && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            Package rate updated from <strong>{formatCurrency(order.previousTotal)}</strong> to{' '}
            <strong>{formatCurrency(order.updatedTotal)}</strong> prior to payment.
          </div>
        )}

        {/* Booking Summary */}
        <div className="grid gap-2 rounded-2xl border border-ink-900/10 bg-ivory-50 p-3.5 text-xs sm:grid-cols-2">
          <p>
            <strong>Booking ID:</strong> <span className="font-mono">{booking.bookingCode}</span>
          </p>
          <p>
            <strong>Order Ref:</strong> <span className="font-mono">{order?.orderId || '—'}</span>
          </p>
          <p className="sm:col-span-2">
            <strong>Payable Amount:</strong>{' '}
            <span className="font-editorial text-lg font-semibold text-ocean-950">
              {formatCurrency(booking.pricing?.totalAmount || 0)}
            </span>
          </p>
        </div>

        {/* Payment Method Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-sand-100/80 p-1.5">
          <button
            type="button"
            disabled={processing}
            onClick={() => setMethod('Demo QR')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition disabled:opacity-60 ${
              method === 'Demo QR'
                ? 'bg-ocean-900 text-ivory-50 shadow-sm'
                : 'text-ink-700 hover:bg-ivory-50'
            }`}
          >
            <QrCode className="h-4 w-4" /> Demo QR Code
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={() => setMethod('Demo Card')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition disabled:opacity-60 ${
              method === 'Demo Card'
                ? 'bg-ocean-900 text-ivory-50 shadow-sm'
                : 'text-ink-700 hover:bg-ivory-50'
            }`}
          >
            <CreditCard className="h-4 w-4" /> Demo Card
          </button>
        </div>

        {/* Method Body */}
        {method === 'Demo QR' ? (
          <div className="flex flex-col items-center rounded-2xl border border-gold-500/35 bg-ivory-50 p-5 text-center">
            <span className="mb-3 rounded-full border border-gold-500/40 bg-ocean-900 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300">
              DEMO PAYMENT QR · NO REAL CHARGE
            </span>
            <div className="rounded-2xl border-2 border-ocean-900/20 bg-white p-3 shadow-sm ring-2 ring-gold-400/35">
              <QRCodeSVG
                value={demoPaymentQrPayload}
                size={220}
                bgColor="#FFFFFF"
                fgColor="#000000"
                level="M"
                marginSize={4}
                className="block h-[220px] w-[220px]"
                title={`Demo Payment QR for ${booking.bookingCode}`}
              />
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-gold-500/35 bg-sand-100/80 px-4 py-2 text-xs">
              <span className="font-mono font-semibold text-ocean-950">
                Booking ID: {booking.bookingCode}
              </span>
              <span className="text-gold-600">•</span>
              <span className="font-semibold text-ocean-950">
                Payable:{' '}
                <span className="font-editorial text-base text-ocean-900">
                  {formatCurrency(booking.pricing?.totalAmount || 0)}
                </span>
              </span>
            </div>
            <p className="mt-2 text-[11px] text-ink-500">
              Simulated checkout QR only — does not initiate real UPI or transfer money.
            </p>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-ink-900/10 bg-ivory-50 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-wider text-ocean-900">
                Sample Demo Card (Not Stored)
              </span>
              <span className="font-mono text-[11px] text-gold-700">VISA DEMO</span>
            </div>
            <div>
              <label htmlFor="demo-card-num" className="block text-[11px] font-medium text-ink-600">
                Sample Card Number
              </label>
              <input
                id="demo-card-num"
                type="text"
                readOnly
                value="4111 •••• •••• 1111 (Sample Test Card)"
                className="mt-1 w-full rounded-xl border border-ink-900/15 bg-sand-100/70 px-3 py-2 font-mono text-xs text-ocean-950"
              />
            </div>
            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-6">
                <label htmlFor="demo-card-holder" className="block text-[11px] font-medium text-ink-600">
                  Cardholder
                </label>
                <input
                  id="demo-card-holder"
                  type="text"
                  value={sampleCardName}
                  onChange={(e) => setSampleCardName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink-900/15 bg-white px-3 py-2 text-xs text-ocean-950"
                />
              </div>
              <div className="col-span-3">
                <label htmlFor="demo-card-exp" className="block text-[11px] font-medium text-ink-600">
                  Expiry
                </label>
                <input
                  id="demo-card-exp"
                  type="text"
                  maxLength={5}
                  value={sampleCardExpiry}
                  onChange={(e) => setSampleCardExpiry(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink-900/15 bg-white px-3 py-2 font-mono text-xs text-ocean-950"
                />
              </div>
              <div className="col-span-3">
                <label htmlFor="demo-card-cvv" className="block text-[11px] font-medium text-ink-600">
                  CVV
                </label>
                <input
                  id="demo-card-cvv"
                  type="text"
                  maxLength={4}
                  value={sampleCardCvv}
                  onChange={(e) => setSampleCardCvv(e.target.value.replace(/\D/g, ''))}
                  className="mt-1 w-full rounded-xl border border-ink-900/15 bg-white px-3 py-2 font-mono text-xs text-ocean-950"
                />
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
              <Lock className="h-3 w-3 text-gold-600" />
              Real card numbers and CVVs are never collected, charged, or persisted.
            </p>
          </div>
        )}

        {/* Simulation Outcome Controls */}
        <div className="space-y-2 border-t border-ink-900/10 pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
            Simulate Gateway Response ({method})
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => triggerOutcome('SUCCESS')}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-700 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {processing && pendingAction === 'SUCCESS' ? 'Confirming...' : 'Simulate Success'}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => triggerOutcome('PENDING')}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-400 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Clock className="h-3.5 w-3.5" />
              {processing && pendingAction === 'PENDING' ? 'Updating...' : 'Simulate Pending'}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => triggerOutcome('FAILED')}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <XCircle className="h-3.5 w-3.5" />
              {processing && pendingAction === 'FAILED' ? 'Recording...' : 'Simulate Failed'}
            </button>
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={processing}
              onClick={onClose}
              className="rounded-full border border-ink-900/15 px-5 py-2 text-xs font-semibold text-ink-600 hover:bg-sand-100 disabled:opacity-50"
            >
              Pay Later
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
