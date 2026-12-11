import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import Loader from '../components/Loader';
import ProtectedRoute from '../components/ProtectedRoute';
import AdminRoute from '../components/AdminRoute';
import UserOnlyRoute from '../components/UserOnlyRoute';

const HomePage = lazy(() => import('../pages/HomePage'));
const ExplorePage = lazy(() => import('../pages/ExplorePage'));
const DestinationDetailPage = lazy(() => import('../pages/DestinationDetailPage'));
const PackagesPage = lazy(() => import('../pages/PackagesPage'));
const PackageDetailPage = lazy(() => import('../pages/PackageDetailPage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const AuthPage = lazy(() => import('../pages/AuthPage'));
const AdminAuthPage = lazy(() => import('../pages/AdminAuthPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const CheckoutPage = lazy(() => import('../pages/CheckoutPage'));
const BookingConfirmationPage = lazy(() => import('../pages/BookingConfirmationPage'));
const TicketVerificationPage = lazy(() => import('../pages/TicketVerificationPage'));
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<UserOnlyRoute><HomePage /></UserOnlyRoute>} />
            <Route path="/explore" element={<UserOnlyRoute><ExplorePage /></UserOnlyRoute>} />
            <Route path="/destinations/:slug" element={<UserOnlyRoute><DestinationDetailPage /></UserOnlyRoute>} />
            <Route path="/packages" element={<UserOnlyRoute><PackagesPage /></UserOnlyRoute>} />
            <Route path="/packages/:slug" element={<UserOnlyRoute><PackageDetailPage /></UserOnlyRoute>} />
            <Route path="/about" element={<UserOnlyRoute><AboutPage /></UserOnlyRoute>} />
            <Route path="/login" element={<UserOnlyRoute><AuthPage mode="login" /></UserOnlyRoute>} />
            <Route path="/register" element={<UserOnlyRoute><AuthPage mode="register" /></UserOnlyRoute>} />
            <Route path="/admin/login" element={<AdminAuthPage mode="login" />} />
            <Route path="/admin/register" element={<AdminAuthPage mode="register" />} />
            <Route path="/dashboard" element={<ProtectedRoute><UserOnlyRoute><DashboardPage /></UserOnlyRoute></ProtectedRoute>} />
            <Route path="/checkout/:slug" element={<ProtectedRoute><UserOnlyRoute><CheckoutPage /></UserOnlyRoute></ProtectedRoute>} />
            <Route path="/bookings/:code" element={<ProtectedRoute><UserOnlyRoute><BookingConfirmationPage /></UserOnlyRoute></ProtectedRoute>} />
            <Route path="/verify-ticket" element={<TicketVerificationPage />} />
            <Route path="/verify-ticket/:ticketId" element={<TicketVerificationPage />} />
            <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
            <Route path="/admin/*" element={<AdminRoute><Navigate to="/admin" replace /></AdminRoute>} />
            <Route path="*" element={<UserOnlyRoute><HomePage /></UserOnlyRoute>} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
