import Destination from '../models/Destination.js';

const SORT_MAP = {
  featured: { isFeatured: -1, rating: -1 },
  'price-asc': { startingPrice: 1 },
  'price-desc': { startingPrice: -1 },
  rating: { rating: -1 },
  experiences: { experiencesCount: -1 },
};

export async function queryDestinations(queryParams) {
  const { q, country, category, season, maxPrice, minRating, featured, sort = 'featured', page = 1, limit = 12 } = queryParams;
  const filter = {};

  if (country && country !== 'All') filter.country = new RegExp(`^${country}$`, 'i');
  if (category && category !== 'All') filter.categories = category;
  if (season && season !== 'All') filter.seasons = season;
  if (maxPrice) filter.startingPrice = { $lte: Number(maxPrice) };
  if (minRating) filter.rating = { $gte: Number(minRating) };
  if (featured === 'true') filter.isFeatured = true;
  if (q) {
    const regex = new RegExp(q, 'i');
    filter.$or = [
      { name: regex },
      { country: regex },
      { region: regex },
      { tagline: regex },
      { categories: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Destination.find(filter).sort(SORT_MAP[sort] || SORT_MAP.featured).skip(skip).limit(limit).lean(),
    Destination.countDocuments(filter),
  ]);

  return {
    items,
    meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function findDestinationBySlug(slug) {
  return Destination.findOne({ slug: slug.toLowerCase() }).lean();
}
