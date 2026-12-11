import api from './api';
import { DESTINATIONS, PACKAGES } from '../data/catalogData';

export async function fetchDestinations(params = {}) {
  try {
    const { data } = await api.get('/destinations', { params });
    if (Array.isArray(data?.data) && data.data.length > 0) {
      return { items: data.data, meta: data.meta, source: 'api' };
    }
  } catch {
    // Local catalog fallback
  }
  return {
    items: DESTINATIONS,
    meta: { total: DESTINATIONS.length, page: 1, limit: DESTINATIONS.length, totalPages: 1 },
    source: 'local-fallback',
  };
}

export async function fetchPackages(params = {}) {
  try {
    const { data } = await api.get('/packages', { params });
    if (Array.isArray(data?.data)) {
      return { items: data.data, meta: data.meta, source: 'api' };
    }
  } catch {
    // Local catalog / demo state fallback
  }
  try {
    const raw = localStorage.getItem('travelease_demo_admin_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.packages) && parsed.packages.length > 0) {
        const available = parsed.packages.filter((p) => p.isAvailable !== false);
        return {
          items: available,
          meta: { total: available.length, page: 1, limit: available.length || 10, totalPages: 1 },
          source: 'demo-storage',
        };
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return {
    items: PACKAGES,
    meta: { total: PACKAGES.length, page: 1, limit: PACKAGES.length, totalPages: 1 },
    source: 'local-fallback',
  };
}

export async function fetchPackageBySlug(slug) {
  try {
    const { data } = await api.get(`/packages/${encodeURIComponent(slug)}`);
    if (data?.data) return { item: data.data, source: 'api' };
  } catch {
    // Fallback below
  }
  const { items } = await fetchPackages({ limit: 100 });
  const matched = items.find((p) => p.slug === slug || p._id === slug || p.id === slug) || PACKAGES[0];
  return { item: matched, source: 'fallback' };
}
