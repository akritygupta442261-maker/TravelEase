import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', index: true },
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', index: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    authorName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 120, default: '' },
    comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1500 },
    tripType: { type: String, default: 'Curated Journey' },
    photos: [{ type: String }],
    isVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    moderatedAt: { type: Date, default: null },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    moderationNote: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

reviewSchema.index(
  { user: 1, booking: 1 },
  { unique: true, partialFilterExpression: { booking: { $type: 'objectId' } } }
);

const Review = mongoose.model('Review', reviewSchema);
export default Review;
