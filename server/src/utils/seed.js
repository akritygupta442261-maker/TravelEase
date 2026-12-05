import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Coupon from '../models/Coupon.js';
import Review from '../models/Review.js';
import { SEED_COUPONS, SEED_DESTINATIONS, SEED_PACKAGES, SEED_USERS } from './seedData.js';

async function runSeed() {
  await connectDB();

  await Promise.all([
    Review.deleteMany({}),
    Package.deleteMany({}),
    Destination.deleteMany({}),
    Coupon.deleteMany({}),
    User.deleteMany({}),
  ]);

  const createdUsers = [];
  for (const userPayload of SEED_USERS) {
    const user = await User.create(userPayload);
    createdUsers.push(user);
  }
  const travelerUser = createdUsers[0];

  const createdDestinations = await Destination.insertMany(SEED_DESTINATIONS);
  const destBySlug = new Map(createdDestinations.map((d) => [d.slug, d]));

  const packageDocs = SEED_PACKAGES.map((pkg) => ({
    ...pkg,
    destination: destBySlug.get(pkg.destinationSlug)._id,
  }));
  const createdPackages = await Package.insertMany(packageDocs);

  await Coupon.insertMany(SEED_COUPONS);

  const sampleReviews = createdDestinations.slice(0, 4).map((dest, idx) => ({
    user: travelerUser._id,
    destination: dest._id,
    package: createdPackages[idx]?._id,
    authorName: ['Sienna Thorne', 'Aarav Mehta', 'Elena & Marcus Vance', 'Camille Laurent'][idx],
    rating: 5,
    title: `Unforgettable ${dest.name} curation`,
    comment: `TravelEase designed our ${dest.name} itinerary with extraordinary attention to pacing, local expertise, and serene accommodations.`,
    tripType: dest.categories[0] || 'Luxury Retreat',
    isVerified: true,
  }));
  await Review.insertMany(sampleReviews);

  console.log(
    `Seed complete: ${createdUsers.length} users, ${createdDestinations.length} destinations, ${createdPackages.length} packages, ${SEED_COUPONS.length} coupons, ${sampleReviews.length} reviews.`
  );
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
