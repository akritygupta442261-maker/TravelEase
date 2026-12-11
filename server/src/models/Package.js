import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true,
    },
    destinationName: { type: String, required: true, trim: true },
    destinationSlug: { type: String, required: true, trim: true, index: true },
    durationDays: { type: Number, required: true, min: 1, index: true },
    duration: { type: String, required: true },
    price: { type: Number, required: true, min: 0, index: true },
    maxTravelers: { type: Number, default: 6, min: 1, max: 20 },
    rating: { type: Number, default: 4.9, min: 1, max: 5, index: true },
    reviewsCount: { type: Number, default: 0, min: 0 },
    badge: { type: String, default: 'Curated Edition' },
    category: {
      type: String,
      enum: [
        'Adventure',
        'Beach Escape',
        'Cultural Journey',
        'Luxury Retreat',
        'Mountain Escape',
        'Romantic Getaway',
      ],
      required: true,
      index: true,
    },
    image: { type: String, required: true },
    description: { type: String, required: true },
    hotelDetails: { type: String, required: true },
    transportation: { type: String, required: true },
    meals: { type: String, required: true },
    activities: [{ type: String }],
    cancellationPolicy: { type: String, required: true },
    availableDates: [{ type: String }],
    includedServices: [{ type: String }],
    excludedServices: [{ type: String }],
    itinerary: [{ day: String, title: String, detail: String }],
    isTrending: { type: Boolean, default: false, index: true },
    isAvailable: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

packageSchema.index({ title: 'text', destinationName: 'text', description: 'text' });

const Package = mongoose.model('Package', packageSchema);
export default Package;
