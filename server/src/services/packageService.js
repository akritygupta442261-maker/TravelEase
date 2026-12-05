import Package from '../models/Package.js';

const SORT_MAP = {
  featured: { isTrending: -1, rating: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  duration: { durationDays: 1 },
  rating: { rating: -1 },
};

export async function queryPackages(queryParams) {
  const { q, destination, category, minDays, maxDays, maxPrice, trending, sort = 'featured', page = 1, limit = 10 } = queryParams;
  const filter = { isAvailable: true };

  if (destination && destination !== 'All') filter.destinationName = new RegExp(destination, 'i');
  if (category && category !== 'All') filter.category = category;
  if (minDays || maxDays) {
    filter.durationDays = {};
    if (minDays) filter.durationDays.$gte = Number(minDays);
    if (maxDays) filter.durationDays.$lte = Number(maxDays);
  }
  if (maxPrice) filter.price = { $lte: Number(maxPrice) };
  if (trending === 'true') filter.isTrending = true;
  if (q) {
    const regex = new RegExp(q, 'i');
    filter.$or = [
      { title: regex },
      { destinationName: regex },
      { category: regex },
      { description: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Package.find(filter)
      .populate('destination', 'name slug country region coordinates')
      .sort(SORT_MAP[sort] || SORT_MAP.featured)
      .skip(skip)
      .limit(limit)
      .lean(),
    Package.countDocuments(filter),
  ]);

  return {
    items,
    meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function findPackageBySlug(slug) {
  return Package.findOne({ slug: slug.toLowerCase() })
    .populate('destination', 'name slug country region image coordinates weather')
    .lean();
}
