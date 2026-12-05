import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';

/**
 * Keeps the customer-facing travel experience cleanly separated from the Admin Console.
 * Authenticated administrators are routed to /admin instead of booking/wishlist pages.
 */
export default function UserOnlyRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <Loader label="Loading TravelEase..." />;
  if (isAuthenticated && isAdmin) return <Navigate to="/admin" replace />;
  return children;
}
