import mongoose from 'mongoose';

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    country: { type: String, required: true, trim: true, index: true },
    region: { type: String, required: true, trim: true, index: true },
    tagline: { type: String, required: true, trim: true },
    shortDescription: { type: String, required: true, trim: true },
    overview: [{ type: String, required: true }],
    startingPrice: { type: Number, required: true, min: 0, index: true },
    rating: { type: Number, default: 4.8, min: 1, max: 5, index: true },
    reviewCount: { type: Number, default: 0, min: 0 },
    experiencesCount: { type: Number, default: 10, min: 0 },
    bestSeason: { type: String, required: true },
    seasons: {
      type: [String],
      enum: ['Spring', 'Summer', 'Autumn', 'Winter'],
      default: ['Spring', 'Autumn'],
    },
    climate: { type: String, required: true },
    weather: {
      avgTemp: String,
      humidity: String,
      sunshine: String,
      packingNote: String,
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    categories: {
      type: [String],
      enum: [
        'Adventure',
        'Beach Escape',
        'Cultural Journey',
        'Luxury Retreat',
        'Mountain Escape',
        'Romantic Getaway',
      ],
      index: true,
    },
    image: { type: String, required: true },
    gallery: [{ type: String }],
    highlight: { type: String, default: '' },
    attractions: [{ name: String, note: String }],
    thingsToDo: [{ type: String }],
    foodRecommendations: [{ dish: String, spot: String }],
    travelTips: [{ type: String }],
    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

destinationSchema.index({ name: 'text', country: 'text', region: 'text', tagline: 'text' });

const Destination = mongoose.model('Destination', destinationSchema);
export default Destination;
