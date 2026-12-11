import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  LogOut,
  Menu,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createCouponAdmin,
  deleteCouponAdmin,
  deleteDestinationAdmin,
  deletePackageAdmin,
  deleteReviewAdmin,
  fetchAdminOverview,
  loadAdminDashboard,
  moderateReviewAdmin,
  replySupportTicketAdmin,
  saveDestinationAdmin,
  savePackageAdmin,
  savePaymentNoteAdmin,
  toggleCouponAdmin,
  updateBookingStatusAdmin,
  updateSupportStatusAdmin,
  updateUserAdmin,
} from '../services/adminService';
import AdminSidebar, { ADMIN_SIDEBAR_ITEMS } from '../components/admin/AdminSidebar';
import Loader from '../components/Loader';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminBookingsTab from '../components/admin/AdminBookingsTab';
import AdminPaymentsTab from '../components/admin/AdminPaymentsTab';
import AdminSupportTab from '../components/admin/AdminSupportTab';
import AdminActivitiesTab from '../components/admin/AdminActivitiesTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import AdminDestinationsTab from '../components/admin/AdminDestinationsTab';
import AdminPackagesTab from '../components/admin/AdminPackagesTab';
import { AdminCouponsTab, AdminReviewsTab } from '../components/admin/AdminReviewsCouponsTabs';
import AdminAnalyticsTab from '../components/admin/AdminAnalyticsTab';
import AdminSettingsTab from '../components/admin/AdminSettingsTab';

const VALID_TABS = new Set(ADMIN_SIDEBAR_ITEMS.map((item) => item.id));

export default function AdminDashboardPage() {
  const { user, logout, updateProfile, changePassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isDemo = Boolean(user?.isDemoSession);

  const rawTab = searchParams.get('tab');
  const activeTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : 'overview';

  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [range, setRange] = useState('year');
  const [loading, setLoading] = useState(true);
  const [loadingRange, setLoadingRange] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    if (rawTab && !VALID_TABS.has(rawTab)) {
      setSearchParams({ tab: 'overview' }, { replace: true });
    }
  }, [rawTab, setSearchParams]);

  const setActiveTab = (nextTab) => {
    if (!VALID_TABS.has(nextTab)) return;
    setSearchParams({ tab: nextTab });
    setNotifOpen(false);
  };

  const refresh = useCallback(
    async (silent = false, targetRange = range) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setLoadError('');
      try {
        setData(await loadAdminDashboard({ isDemo, range: targetRange }));
      } catch (err) {
        const message = err?.message || 'Unable to load admin console data.';
        setLoadError(message);
        showToast({ type: 'error', title: 'Failed to load admin console', description: message });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isDemo, range, showToast]
  );

  useEffect(() => {
    refresh(false, range);
    // Initial fetch runs on mount / session change; range switches are handled cleanly via handleRangeChange
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo]);

  const handleRangeChange = async (nextRange) => {
    setRange(nextRange);
    setLoadingRange(true);
    try {
      const nextOverview = await fetchAdminOverview({ range: nextRange, isDemo });
      setData((prev) => (prev ? { ...prev, overview: nextOverview } : prev));
    } catch (err) {
      showToast({ type: 'error', title: 'Filter update failed', description: err.message });
    } finally {
      setLoadingRange(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'info', title: 'Signed out', description: 'Admin session closed.' });
    navigate('/admin/login', { replace: true });
  };

  if (loading && !data) {
    return (
      <div className="te-admin-shell min-h-screen bg-[#061815] text-ivory-50">
        <Loader label="Loading TravelEase operations console..." />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="te-admin-shell flex min-h-screen items-center justify-center bg-[#061815] px-4 text-ivory-50">
        <div className="w-full max-w-lg rounded-3xl border border-red-400/40 bg-ocean-900/80 p-8 text-center shadow-editorial">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
          <h1 className="mt-3 font-editorial text-3xl font-medium text-white">
            Unable to Load Admin Dashboard
          </h1>
          <p className="mt-2 text-sm text-ivory-200/75">
            {loadError || 'An unexpected error occurred while fetching admin dashboard data.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => refresh(false, range)}
              className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ocean-950 transition hover:bg-gold-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ivory-100 hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const {
    overview,
    destinations,
    packages = [],
    bookings = [],
    payments = { records: [], summary: {} },
    users,
    activities = {},
    analytics,
    reviews,
    supportTickets = [],
    coupons,
  } = data;

  const stats = overview?.stats || {};
  const pendingBookingsCount = stats.pendingBookings || 0;
  const pendingReviewsCount = stats.pendingReviews || 0;
  const pendingSupportCount = stats.pendingSupportTickets || 0;
  const totalNotifications = pendingBookingsCount + pendingReviewsCount + pendingSupportCount;

  const currentMeta = ADMIN_SIDEBAR_ITEMS.find((i) => i.id === activeTab) || ADMIN_SIDEBAR_ITEMS[0];

  return (
    <div className="te-admin-shell flex min-h-screen bg-[#061815] text-ivory-50">
      {/* LEFT VERTICAL SIDEBAR */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        badges={{
          bookings: pendingBookingsCount,
          reviews: pendingReviewsCount,
          support: pendingSupportCount,
        }}
      />

      {/* RIGHT MAIN CONTENT AREA */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-all duration-300 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Top Content Header (Title, Description, Notifications, Admin Profile, Logout) */}
        <header className="sticky top-0 z-30 border-b border-gold-400/20 bg-ocean-950/95 px-4 py-4 backdrop-blur-xl sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open sidebar navigation"
                className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-ocean-900/75 text-ivory-100 hover:border-gold-400/50 hover:text-gold-300 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-editorial text-2xl font-medium text-white sm:text-3xl">
                  {currentMeta.shortTitle}
                </h1>
                <p className="mt-0.5 truncate text-xs text-ivory-200/70">
                  {currentMeta.description}
                </p>
              </div>
            </div>

            {/* Right Header Controls */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => refresh(true, range)}
                disabled={refreshing}
                title="Refresh admin data"
                aria-label="Refresh admin data"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-ocean-900/70 text-ivory-100 transition hover:border-gold-400/50 hover:text-gold-300 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>

              {/* Notification Icon + Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Admin notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-ocean-900/70 text-ivory-100 transition hover:border-gold-400/50 hover:text-gold-300"
                >
                  <Bell className="h-4 w-4" />
                  {totalNotifications > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold-400 px-1 text-[10px] font-bold text-ocean-950">
                      {totalNotifications > 99 ? '99+' : totalNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-gold-400/30 bg-ocean-950 p-4 text-xs shadow-editorial">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                      Attention Needed
                    </p>
                    <div className="mt-3 space-y-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('bookings')}
                        className="flex w-full items-center justify-between rounded-xl bg-ocean-900/80 px-3 py-2 text-left hover:bg-ocean-900"
                      >
                        <span className="text-ivory-100">Pending Bookings</span>
                        <span className="font-bold text-gold-300">{pendingBookingsCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('support')}
                        className="flex w-full items-center justify-between rounded-xl bg-ocean-900/80 px-3 py-2 text-left hover:bg-ocean-900"
                      >
                        <span className="text-ivory-100">Open Support Tickets</span>
                        <span className="font-bold text-gold-300">{pendingSupportCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('reviews')}
                        className="flex w-full items-center justify-between rounded-xl bg-ocean-900/80 px-3 py-2 text-left hover:bg-ocean-900"
                      >
                        <span className="text-ivory-100">Pending Review Checks</span>
                        <span className="font-bold text-gold-300">{pendingReviewsCount}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Profile Pill */}
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="inline-flex items-center gap-2 rounded-full border border-gold-400/35 bg-ocean-900/80 px-3.5 py-1.5 text-left transition hover:border-gold-400"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-400 font-editorial text-sm font-bold text-ocean-950">
                  {user?.name?.charAt(0) || 'A'}
                </span>
                <span className="hidden sm:block">
                  <span className="block text-xs font-semibold leading-tight text-white">
                    {user?.name || 'Admin'}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-gold-300">
                    <Shield className="h-2.5 w-2.5" /> {isDemo ? 'Demo Admin' : 'Administrator'}
                  </span>
                </span>
              </button>

              {/* Logout Button */}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-2 text-xs font-semibold text-ivory-100 transition hover:border-red-400/60 hover:bg-red-950/50 hover:text-red-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Section Body */}
        <main className="flex-1 px-4 py-7 sm:px-8">
          <div className="mx-auto max-w-[1440px]">
            {activeTab === 'overview' && (
              <AdminOverviewTab
                overview={overview}
                range={range}
                onRangeChange={handleRangeChange}
                loadingRange={loadingRange}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'bookings' && (
              <AdminBookingsTab
                bookings={bookings}
                onUpdateStatus={async (id, status, reason) => {
                  try {
                    await updateBookingStatusAdmin(id, status, reason, { isDemo });
                    showToast({
                      type: 'success',
                      title: 'Booking updated',
                      description: `Status updated to ${status}`,
                    });
                    refresh(true, range);
                    return true;
                  } catch (err) {
                    showToast({ type: 'error', title: 'Update failed', description: err.message });
                    return false;
                  }
                }}
              />
            )}

            {activeTab === 'payments' && (
              <AdminPaymentsTab
                payments={payments}
                onSaveNote={async (bookingId, note) => {
                  try {
                    const updated = await savePaymentNoteAdmin(bookingId, note, { isDemo });
                    showToast({ type: 'success', title: 'Internal payment note saved' });
                    refresh(true, range);
                    return updated;
                  } catch (err) {
                    showToast({ type: 'error', title: 'Could not save note', description: err.message });
                    return null;
                  }
                }}
              />
            )}

            {activeTab === 'support' && (
              <AdminSupportTab
                tickets={supportTickets}
                onUpdateStatus={async (id, status) => {
                  try {
                    const updated = await updateSupportStatusAdmin(id, status, { isDemo });
                    showToast({ type: 'success', title: `Ticket marked ${status}` });
                    refresh(true, range);
                    return updated;
                  } catch (err) {
                    showToast({ type: 'error', title: 'Status update failed', description: err.message });
                    return null;
                  }
                }}
                onReply={async (id, payload) => {
                  try {
                    const updated = await replySupportTicketAdmin(id, payload, { isDemo });
                    showToast({ type: 'success', title: 'Reply sent to traveler' });
                    refresh(true, range);
                    return updated;
                  } catch (err) {
                    showToast({ type: 'error', title: 'Reply failed', description: err.message });
                    return null;
                  }
                }}
              />
            )}

            {activeTab === 'activities' && <AdminActivitiesTab activities={activities} />}

            {activeTab === 'users' && (
              <AdminUsersTab
                users={users}
                currentUserId={user?.id || user?._id}
                onToggleActive={async (targetUser, reason = '') => {
                  try {
                    const nextActive = !(targetUser.isActive !== false);
                    await updateUserAdmin(targetUser._id, { isActive: nextActive, reason }, { isDemo });
                    showToast({
                      type: nextActive ? 'success' : 'info',
                      title: nextActive ? 'User unblocked' : 'User blocked',
                      description: targetUser.email,
                    });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Action blocked', description: err.message });
                  }
                }}
              />
            )}

            {activeTab === 'destinations' && (
              <AdminDestinationsTab
                destinations={destinations}
                onSave={async (payload, editId) => {
                  try {
                    await saveDestinationAdmin(payload, editId, { isDemo });
                    showToast({ type: 'success', title: 'Destination saved' });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Could not save destination', description: err.message });
                  }
                }}
                onDelete={async (id, name) => {
                  try {
                    await deleteDestinationAdmin(id, { isDemo });
                    showToast({ type: 'info', title: `Deleted ${name}` });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Delete failed', description: err.message });
                  }
                }}
              />
            )}

            {activeTab === 'packages' && (
              <AdminPackagesTab
                packages={packages}
                destinations={destinations}
                onSave={async (payload, editId) => {
                  try {
                    await savePackageAdmin(payload, editId, { isDemo });
                    showToast({ type: 'success', title: editId ? 'Package updated' : 'Package created' });
                    refresh(true, range);
                    return true;
                  } catch (err) {
                    showToast({ type: 'error', title: 'Could not save package', description: err.message });
                    return false;
                  }
                }}
                onToggleActive={async (pkg) => {
                  try {
                    const nextAvailable = pkg.isAvailable === false;
                    await savePackageAdmin({ isAvailable: nextAvailable }, pkg._id || pkg.id, { isDemo });
                    showToast({
                      type: 'success',
                      title: nextAvailable ? 'Package marked available' : 'Package marked sold out',
                      description: pkg.title,
                    });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Could not update package', description: err.message });
                  }
                }}
                onToggleFeatured={async (pkg) => {
                  try {
                    const nextTrending = !pkg.isTrending;
                    await savePackageAdmin({ isTrending: nextTrending }, pkg._id || pkg.id, { isDemo });
                    showToast({
                      type: 'success',
                      title: nextTrending ? 'Package featured' : 'Removed from featured',
                      description: pkg.title,
                    });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Could not update package', description: err.message });
                  }
                }}
                onDelete={async (id, title) => {
                  try {
                    await deletePackageAdmin(id, { isDemo });
                    showToast({ type: 'info', title: `Deleted ${title}` });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Delete failed', description: err.message });
                  }
                }}
              />
            )}

            {activeTab === 'reviews' && (
              <AdminReviewsTab
                reviews={reviews}
                onModerateReview={async (id, payload) => {
                  try {
                    await moderateReviewAdmin(id, payload, { isDemo });
                    showToast({ type: 'success', title: `Review ${payload.status}` });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Moderation failed', description: err.message });
                  }
                }}
                onDeleteReview={async (id) => {
                  try {
                    await deleteReviewAdmin(id, { isDemo });
                    showToast({ type: 'info', title: 'Review removed' });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Could not remove review', description: err.message });
                  }
                }}
              />
            )}

            {activeTab === 'coupons' && (
              <AdminCouponsTab
                coupons={coupons}
                onCreateCoupon={async (form) => {
                  try {
                    await createCouponAdmin(form, { isDemo });
                    showToast({ type: 'success', title: 'Coupon created' });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Coupon creation failed', description: err.message });
                  }
                }}
                onToggleCoupon={async (id) => {
                  try {
                    await toggleCouponAdmin(id, { isDemo });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Update failed', description: err.message });
                  }
                }}
                onDeleteCoupon={async (id) => {
                  try {
                    await deleteCouponAdmin(id, { isDemo });
                    showToast({ type: 'info', title: 'Coupon deleted' });
                    refresh(true, range);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Delete failed', description: err.message });
                  }
                }}
              />
            )}

            {activeTab === 'analytics' && <AdminAnalyticsTab analytics={analytics} />}

            {activeTab === 'settings' && (
              <AdminSettingsTab
                user={user}
                isDemo={isDemo}
                onUpdateProfile={updateProfile}
                onChangePassword={changePassword}
                onNotify={showToast}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
