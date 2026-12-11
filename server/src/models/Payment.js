import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bookingCode: { type: String, required: true, uppercase: true, trim: true, index: true },
    transactionId: { type: String, required: true, unique: true, trim: true, index: true },
    orderId: { type: String, default: null, trim: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    paymentMode: {
      type: String,
      enum: ['DEMO', 'LIVE'],
      default: 'DEMO',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['Demo QR', 'Demo Card', 'Razorpay'],
      default: 'Demo QR',
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'PENDING', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
      index: true,
    },
    isDemo: { type: Boolean, default: true, index: true },
    attemptNumber: { type: Number, default: 1, min: 1 },
    adminNotes: { type: String, trim: true, maxlength: 1000, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

paymentSchema.index({ booking: 1, createdAt: -1 });
paymentSchema.index(
  { booking: 1 },
  {
    name: 'uniq_booking_success_payment',
    unique: true,
    partialFilterExpression: { status: 'SUCCESS' },
  }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
