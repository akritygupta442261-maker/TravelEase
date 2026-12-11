import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Coupon from '../models/Coupon.js';
import Review from '../models/Review.js';
import { SEED_COUPONS, SEED_DESTINATIONS, SEED_PACKAGES, SEED_USERS } from './seedData.js';

/**
 * Populates initial demo/catalog data ONLY when collections are completely empty.
 * Existing database records are never deleted or overwritten.
 */
export async function seedIfEmpty() {
  const [userCount, destCount, pkgCount, couponCount] = await Promise.all([
    User.countDocuments(),
    Destination.countDocuments(),
    Package.countDocuments(),
    Coupon.countDocuments(),
  ]);

  if (userCount > 0 && destCount > 0 && pkgCount > 0) {
    return { seeded: false };
  }

  let travelerUser = await User.findOne({ role: 'user' });
  if (userCount === 0) {
    for (const userPayload of SEED_USERS) {
      const created = await User.create(userPayload);
      if (!travelerUser && created.role === 'user') travelerUser = created;
    }
  }

  let createdDestinations = [];
  if (destCount === 0) {
    createdDestinations = await Destination.insertMany(SEED_DESTINATIONS);
  } else {
    createdDestinations = await Destination.find().lean();
  }

  let createdPackages = [];
  if (pkgCount === 0) {
    const destBySlug = new Map(createdDestinations.map((d) => [d.slug, d]));
    const packageDocs = SEED_PACKAGES.map((pkg) => ({
      ...pkg,
      destination: destBySlug.get(pkg.destinationSlug)?._id,
    })).filter((pkg) => Boolean(pkg.destination));

    if (packageDocs.length > 0) {
      createdPackages = await Package.insertMany(packageDocs);
    }
  } else {
    createdPackages = await Package.find().lean();
  }

  if (couponCount === 0) {
    await Coupon.insertMany(SEED_COUPONS);
  }

  const reviewCount = await Review.countDocuments();
  if (reviewCount === 0 && travelerUser && createdDestinations.length > 0) {
    const sampleReviews = createdDestinations.slice(0, 4).map((dest, idx) => ({
      user: travelerUser._id,
      destination: dest._id,
      package: createdPackages[idx]?._id,
      authorName: ['Sienna Thorne', 'Aarav Mehta', 'Elena & Marcus Vance', 'Camille Laurent'][idx],
      rating: 5,
      title: `Unforgettable ${dest.name} curation`,
      comment: `TravelEase designed our ${dest.name} itinerary with extraordinary attention to pacing, local expertise, and serene accommodations.`,
      tripType: dest.categories?.[0] || 'Luxury Retreat',
      isVerified: true,
    }));
    await Review.insertMany(sampleReviews);
  }

  return { seeded: true };
}
