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
    if (Array.isArray(data?.data) && data.data.length > 0) {
      return { items: data.data, meta: data.meta, source: 'api' };
    }
  } catch {
    // Local catalog fallback
  }
  return {
    items: PACKAGES,
    meta: { total: PACKAGES.length, page: 1, limit: PACKAGES.length, totalPages: 1 },
    source: 'local-fallback',
  };
}
