import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const location = useLocation();
  const { isAuthenticated, isAdmin } = useAuth();
  const isAdminConsole = isAuthenticated && isAdmin && location.pathname.startsWith('/admin');

  return (
    <div className="flex min-h-screen flex-col bg-ivory-100 text-ink-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ocean-950 focus:px-5 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-gold-300 focus:shadow-lg"
      >
        Skip to main content
      </a>
      {!isAdminConsole && <Navbar />}
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      {!isAdminConsole && <Footer />}
    </div>
  );
}
