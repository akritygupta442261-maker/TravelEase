import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true, index: true },
    destinationName: { type: String, required: true },
    departureDate: { type: String, required: true },
    travelersCount: { type: Number, required: true, min: 1, max: 20 },
    travelersInfo: [
      {
        fullName: { type: String, required: true, trim: true },
        age: { type: Number, min: 1, max: 120 },
        passportOrId: { type: String, trim: true },
      },
    ],
    leadContact: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, trim: true },
      specialRequests: { type: String, maxlength: 500, default: '' },
    },
    pricing: {
      unitPrice: { type: Number, required: true, min: 0 },
      subtotal: { type: Number, required: true, min: 0 },
      conciergeFee: { type: Number, required: true, min: 0 },
      discountAmount: { type: Number, default: 0, min: 0 },
      totalAmount: { type: Number, required: true, min: 0 },
      currency: { type: String, default: 'INR' },
    },
    couponCode: { type: String, uppercase: true, default: null },
    status: {
      type: String,
      enum: ['Pending', 'PENDING_PAYMENT', 'Confirmed', 'Cancelled', 'Completed'],
      default: 'Pending',
      index: true,
    },
    expiresAt: { type: Date, default: null },
    confirmedAt: { type: Date, default: null },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    paymentMode: { type: String, enum: ['Razorpay', 'Demo'], default: 'Demo' },
    paymentMethod: { type: String, enum: ['Demo QR', 'Demo Card', 'Razorpay'], default: 'Demo QR' },
    paymentNotes: { type: String, trim: true, maxlength: 1000, default: '' },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    ticketId: { type: String, default: null, uppercase: true, trim: true, index: true },
    ticketIssuedAt: { type: Date, default: null },
    cancellationReason: { type: String, default: '' },
    cancelledAt: { type: Date, default: null },
    refundDetails: {
      status: {
        type: String,
        enum: ['None', 'Refund Required', 'Processed', 'Failed'],
        default: 'None',
      },
      refundId: { type: String, default: null },
      requestedAt: { type: Date, default: null },
      processedAt: { type: Date, default: null },
      note: { type: String, default: '' },
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        updatedByName: { type: String, default: 'System' },
        updatedByRole: { type: String, default: 'system' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
