import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CalendarCheck,
  CreditCard,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LineChart,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Settings,
  Shield,
  Sun,
  Tag,
  User,
  Users,
  X,
} from 'lucide-react';
import { useScrollPosition } from '../hooks/useScrollPosition';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import MagneticButton from './MagneticButton';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Explore', to: '/explore' },
  { label: 'Destinations', to: '/#destinations', hash: 'destinations' },
  { label: 'Packages', to: '/packages' },
  { label: 'Experiences', to: '/#experiences', hash: 'experiences' },
  { label: 'About', to: '/about' },
];

export const ADMIN_NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: BarChart3 },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'packages', label: 'Packages', icon: Package },
  { id: 'destinations', label: 'Destinations', icon: MapPin },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'support', label: 'Support', icon: LifeBuoy },
  { id: 'activities', label: 'Activity Logs', icon: Activity },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'analytics', label: 'Reports & Analytics', icon: LineChart },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Navbar() {
  const scrollY = useScrollPosition();
  const location = useLocation();
  const navigate = useNavigate();
  const { savedIds } = useWishlist();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = location.pathname === '/';
  const isSolid = isAdmin || !isHome || scrollY > 56;
  const activeAdminTab = new URLSearchParams(location.search).get('tab') || 'overview';

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash, location.search]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleHashNav = (event, item) => {
    if (!item.hash) return;
    event.preventDefault();
    if (location.pathname !== '/') {
      navigate(`/#${item.hash}`);
      setTimeout(() => {
        const el = document.getElementById(item.hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    const el = document.getElementById(item.hash);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'info', title: 'Signed out', description: 'See you on your next voyage.' });
    navigate('/');
  };

  /* -------------------------------------------------------------------------- */
  /* ROLE-SEPARATED ADMIN NAVIGATION BAR                                        */
  /* -------------------------------------------------------------------------- */
  if (isAuthenticated && isAdmin) {
    return (
      <header className="fixed inset-x-0 top-0 z-50 border-b border-gold-400/20 bg-ocean-950/95 text-ivory-50 shadow-glass backdrop-blur-xl">
        <nav aria-label="Admin primary navigation" className="te-container flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3.5">
            <Link to="/admin?tab=overview" className="group flex shrink-0 items-center focus-visible:rounded-lg" aria-label="TravelEase Admin Dashboard">
              <img
                src="/images/travelease-logo.png"
                alt="TravelEase"
                className="h-11 w-auto object-contain drop-shadow-[0_4px_14px_rgba(6,27,24,0.45)] transition-transform duration-300 group-hover:scale-[1.03] sm:h-12"
              />
            </Link>
            <div className="hidden border-l border-white/15 pl-3.5 sm:block">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-300">
                <Shield className="h-3 w-3" />
                Admin Operations
              </span>
              <p className="text-xs text-ivory-200/75">Management Console</p>
            </div>
          </div>

          {/* Desktop Admin Controls */}
          <div className="hidden items-center gap-2.5 lg:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Light Theme' : 'Dark Theme'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-ivory-100 transition hover:border-gold-300 hover:text-gold-300"
            >
              {isDark ? <Sun className="h-4 w-4 text-gold-300" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/admin?tab=settings"
              className="inline-flex items-center gap-2 rounded-full border border-gold-400/35 bg-ocean-900/80 px-3.5 py-1.5 text-xs font-semibold text-gold-300 transition hover:bg-ocean-800"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{user?.name || 'Admin'}</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-medium text-ivory-100 transition hover:border-red-300/60 hover:bg-red-950/40 hover:text-red-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>

          {/* Mobile Admin Controls */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-ivory-50"
            >
              {isDark ? <Sun className="h-4 w-4 text-gold-300" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close admin menu' : 'Open admin menu'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-ocean-900/70 text-ivory-50"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {/* Desktop Admin Management Navigation Strip */}
        <div className="hidden border-t border-white/10 bg-ocean-900/55 lg:block">
          <div className="te-container">
            <ul className="flex flex-wrap items-center gap-2 overflow-x-auto py-2.5" aria-label="Admin management sections">
              {ADMIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = location.pathname.startsWith('/admin') && activeAdminTab === item.id;
                return (
                  <li key={item.id} className="shrink-0">
                    <Link
                      to={`/admin?tab=${item.id}`}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium whitespace-nowrap transition ${
                        active
                          ? 'bg-gold-400 font-semibold text-ocean-950 shadow-sm'
                          : 'text-ivory-100/85 hover:bg-white/10 hover:text-gold-300'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Mobile Admin Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="mx-4 mb-4 mt-2 max-h-[75vh] overflow-y-auto rounded-3xl border border-gold-400/20 bg-ocean-950/98 p-5 text-ivory-100 shadow-glass backdrop-blur-xl lg:hidden"
            >
              <p className="mb-3 flex items-center gap-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                <Shield className="h-3.5 w-3.5" />
                Admin Sections
              </p>
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname.startsWith('/admin') && activeAdminTab === item.id;
                  return (
                    <li key={item.id}>
                      <Link
                        to={`/admin?tab=${item.id}`}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                          active ? 'bg-gold-400 font-semibold text-ocean-950' : 'text-ivory-100 hover:bg-white/10 hover:text-gold-300'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-white/20 py-2.5 text-sm font-medium text-ivory-100 hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out ({user?.name || 'Admin'})
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    );
  }

  /* -------------------------------------------------------------------------- */
  /* CUSTOMER / GUEST NAVIGATION BAR (UNCHANGED)                                */
  /* -------------------------------------------------------------------------- */
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        isSolid
          ? isDark
            ? 'border-b border-white/10 bg-ocean-950/90 py-3.5 text-ivory-50 shadow-sm backdrop-blur-xl'
            : 'border-b border-ink-900/10 bg-ivory-100/90 py-3.5 text-ocean-950 shadow-sm backdrop-blur-xl'
          : 'bg-gradient-to-b from-ocean-950/75 via-ocean-950/35 to-transparent py-5 text-ivory-50'
      }`}
    >
      <nav aria-label="Primary navigation" className="te-container flex items-center justify-between gap-4">
        <Link to="/" className="group flex shrink-0 items-center focus-visible:rounded-lg" aria-label="TravelEase Home">
          <img
            src="/images/travelease-logo.png"
            alt="TravelEase"
            className="h-12 w-auto object-contain drop-shadow-[0_4px_14px_rgba(6,27,24,0.45)] transition-transform duration-300 group-hover:scale-[1.03] sm:h-14"
          />
        </Link>

        {/* Desktop Links */}
        <ul className="hidden items-center gap-6 xl:flex">
          {NAV_LINKS.map((item) => (
            <li key={item.label}>
              {item.hash ? (
                <a
                  href={item.to}
                  onClick={(e) => handleHashNav(e, item)}
                  className={`text-[13px] font-medium tracking-wide transition hover:text-gold-500 ${
                    isSolid && !isDark ? 'text-ink-700' : 'text-ivory-100/90'
                  }`}
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `relative text-[13px] font-medium tracking-wide transition hover:text-gold-500 ${
                      isActive ? 'text-gold-500' : isSolid && !isDark ? 'text-ink-700' : 'text-ivory-100/90'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )}
            </li>
          ))}
        </ul>

        {/* Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Light Theme' : 'Dark Theme'}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
              isSolid && !isDark
                ? 'border-ink-900/15 text-ocean-900 hover:border-gold-500 hover:text-gold-600'
                : 'border-white/20 text-ivory-100 hover:border-gold-300 hover:text-gold-300'
            }`}
          >
            {isDark ? <Sun className="h-4 w-4 text-gold-300" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/explore?saved=true"
            aria-label={`Saved destinations (${savedIds.length})`}
            className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition ${
              isSolid && !isDark
                ? 'border-ink-900/15 text-ocean-900 hover:border-gold-500 hover:text-gold-600'
                : 'border-white/20 text-ivory-100 hover:border-gold-300 hover:text-gold-300'
            }`}
          >
            <Heart className={`h-4 w-4 ${savedIds.length > 0 ? 'fill-gold-500 text-gold-500' : ''}`} />
            {savedIds.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-ocean-950">
                {savedIds.length}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/dashboard"
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  isSolid && !isDark
                    ? 'bg-ocean-900 text-ivory-50 hover:bg-ocean-800'
                    : 'bg-gold-400 text-ocean-950 hover:bg-gold-300'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                {user?.name?.split(' ')[0] || 'Dashboard'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                  isSolid && !isDark ? 'border-ink-900/15 text-ink-700 hover:bg-sand-100' : 'border-white/20 text-ivory-100 hover:bg-white/10'
                }`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/admin/login"
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition ${
                  isSolid && !isDark
                    ? 'border-gold-600/35 text-gold-600 hover:bg-gold-500/10'
                    : 'border-gold-300/35 text-gold-300 hover:bg-white/10'
                }`}
              >
                <Shield className="h-3 w-3" />
                Admin
              </Link>
              <Link
                to="/login"
                className={`rounded-full px-3.5 py-2 text-[13px] font-medium transition ${
                  isSolid && !isDark ? 'text-ocean-900 hover:bg-sand-100' : 'text-ivory-100 hover:bg-white/10'
                }`}
              >
                Login
              </Link>
              <MagneticButton
                as={Link}
                to="/register"
                className={`rounded-full px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.16em] transition ${
                  isSolid && !isDark ? 'bg-ocean-900 text-ivory-50 hover:bg-ocean-800' : 'bg-gold-400 text-ocean-950 hover:bg-gold-300'
                }`}
              >
                Register
              </MagneticButton>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`flex h-10 w-10 items-center justify-center rounded-full border ${
              isSolid && !isDark ? 'border-ink-900/15 text-ocean-950' : 'border-white/20 text-ivory-50'
            }`}
          >
            {isDark ? <Sun className="h-4 w-4 text-gold-300" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/explore?saved=true"
            aria-label={`Saved destinations (${savedIds.length})`}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full border ${
              isSolid && !isDark ? 'border-ink-900/15 text-ocean-950' : 'border-white/20 text-ivory-50'
            }`}
          >
            <Heart className={`h-4 w-4 ${savedIds.length > 0 ? 'fill-gold-500 text-gold-500' : ''}`} />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
              isSolid && !isDark
                ? 'border-ink-900/15 bg-ivory-50 text-ocean-950'
                : 'border-white/25 bg-ocean-950/50 text-ivory-50 backdrop-blur-md'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mx-4 mt-3 rounded-3xl border border-gold-400/20 bg-ocean-950/95 p-6 text-ivory-100 shadow-glass backdrop-blur-xl lg:hidden"
          >
            <ul className="space-y-3">
              {NAV_LINKS.map((item) => (
                <li key={item.label}>
                  {item.hash ? (
                    <a
                      href={item.to}
                      onClick={(e) => { handleHashNav(e, item); setMobileOpen(false); }}
                      className="block rounded-xl px-3 py-2.5 text-base font-medium text-ivory-100 hover:bg-white/10 hover:text-gold-300"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `block rounded-xl px-3 py-2.5 text-base font-medium hover:bg-white/10 ${
                          isActive ? 'bg-white/10 text-gold-300' : 'text-ivory-100'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
            {isAuthenticated ? (
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
                <Link to="/dashboard" className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-400 py-2.5 text-sm font-semibold text-ocean-950">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <button type="button" onClick={handleLogout} className="rounded-full border border-white/20 py-2.5 text-sm font-medium text-ivory-100">
                  Logout
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-2.5 border-t border-white/10 pt-5">
                <div className="grid grid-cols-2 gap-3">
                  <Link to="/login" className="rounded-full border border-white/20 py-2.5 text-center text-sm font-medium text-ivory-100">
                    Login
                  </Link>
                  <Link to="/register" className="rounded-full bg-gold-400 py-2.5 text-center text-sm font-semibold text-ocean-950">
                    Register
                  </Link>
                </div>
                <Link to="/admin/login" className="flex items-center justify-center gap-2 rounded-full border border-gold-300/35 py-2 text-xs font-semibold uppercase tracking-wider text-gold-300">
                  <Shield className="h-3.5 w-3.5" />
                  Admin Login / Register
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
