import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { trackUserActivity } from '../services/activityService';

const WishlistContext = createContext(null);
const STORAGE_KEY = 'travelease_wishlist_v1';

export function WishlistProvider({ children }) {
  const { isAuthenticated, token, user } = useAuth();
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage error
    }
  }, [savedIds]);

  useEffect(() => {
    if (!isAuthenticated || !token || token.startsWith('demo_token_')) return;
    let active = true;
    api
      .get('/wishlist')
      .then(({ data }) => {
        if (!active || !data?.data) return;
        const remoteDestIds = (data.data.destinations || []).map((d) => d._id || d);
        const remotePkgIds = (data.data.packages || []).map((p) => p._id || p);
        setSavedIds((prev) => Array.from(new Set([...remoteDestIds, ...remotePkgIds, ...prev])));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, token]);

  const toggleWishlist = useCallback(
    (id, itemType = 'destination') => {
      let added = false;
      setSavedIds((prev) => {
        if (prev.includes(id)) {
          added = false;
          return prev.filter((item) => item !== id);
        }
        added = true;
        return [...prev, id];
      });
      if (isAuthenticated && token && !token.startsWith('demo_token_') && /^[a-f\d]{24}$/i.test(id)) {
        api.post('/wishlist/toggle', { itemType, itemId: id }).catch(() => {});
      }
      trackUserActivity({
        type: added ? 'wishlist_add' : 'wishlist_remove',
        targetType: itemType,
        targetId: id,
        targetName: id,
        user,
      });
      return added;
    },
    [isAuthenticated, token, user]
  );

  const isSaved = useCallback((id) => savedIds.includes(id), [savedIds]);

  return (
    <WishlistContext.Provider value={{ savedIds, toggleWishlist, isSaved }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within a WishlistProvider');
  return ctx;
}
