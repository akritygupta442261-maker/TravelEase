import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, RefreshCw, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createCouponAdmin,
  deleteCouponAdmin,
  deleteDestinationAdmin,
  deleteReviewAdmin,
  loadAdminDashboard,
  saveDestinationAdmin,
  toggleCouponAdmin,
  updateUserAdmin,
} from '../services/adminService';
import { ADMIN_NAV_ITEMS } from '../components/Navbar';
import Loader from '../components/Loader';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import AdminDestinationsTab from '../components/admin/AdminDestinationsTab';
import { AdminCouponsTab, AdminReviewsTab } from '../components/admin/AdminReviewsCouponsTabs';
import AdminAnalyticsTab from '../components/admin/AdminAnalyticsTab';
import AdminSettingsTab from '../components/admin/AdminSettingsTab';

const VALID_TABS = new Set(ADMIN_NAV_ITEMS.map((item) => item.id));

export default function AdminDashboardPage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const isDemo = Boolean(user?.isDemoSession);

  const rawTab = searchParams.get('tab');
  const activeTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : 'overview';

  // Redirect invalid or removed admin tab URLs (e.g. ?tab=packages/bookings/payments/activities) to Dashboard
  useEffect(() => {
    if (rawTab && !VALID_TABS.has(rawTab)) {
      setSearchParams({ tab: 'overview' }, { replace: true });
    }
  }, [rawTab, setSearchParams]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [data, setData] = useState(null);

  const setActiveTab = (nextTab) => {
    if (!VALID_TABS.has(nextTab)) return;
    setSearchParams({ tab: nextTab });
  };

  const refresh = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setLoadError('');
    try {
      setData(await loadAdminDashboard({ isDemo }));
    } catch (err) {
      const message = err?.message || 'Unable to load admin console data.';
      setLoadError(message);
      showToast({ type: 'error', title: 'Failed to load admin console', description: message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isDemo, showToast]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading && !data) return <Loader label="Loading TravelEase operations console..." />;

  if (!data) {
    return (
      <div className="min-h-screen bg-ivory-100 px-4 pb-24 pt-28 lg:pt-40">
        <div className="te-container max-w-xl">
          <div className="rounded-3xl border border-red-300/60 bg-ivory-50 p-8 text-center shadow-editorial">
            <AlertCircle className="mx-auto h-10 w-10 text-red-700" />
            <h1 className="mt-3 font-editorial text-3xl font-medium text-ocean-950">
              Unable to Load Admin Dashboard
            </h1>
            <p className="mt-2 text-sm text-ink-600">
              {loadError || 'An unexpected error occurred while fetching admin dashboard data.'}
            </p>
            <button
              type="button"
              onClick={() => refresh(false)}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-ocean-900 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ivory-50 transition hover:bg-ocean-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { overview, destinations, users, analytics, reviews, coupons } = data;

  const currentMeta = ADMIN_NAV_ITEMS.find((i) => i.id === activeTab) || ADMIN_NAV_ITEMS[0];

  return (
    <div className="min-h-screen overflow-x-clip bg-ivory-100 pb-24 pt-24 lg:pt-36">
      <div className="te-container">
        {/* Clean Admin Section Header */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl bg-ocean-950 p-6 text-ivory-50 shadow-editorial sm:flex-row sm:items-center sm:p-8">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
              <Shield className="h-3.5 w-3.5" />
              Role-Protected Operations Console {isDemo && '· Demo Mode'}
            </span>
            <h1 className="mt-1.5 font-editorial text-3xl font-medium text-white sm:text-4xl">
              TravelEase <span className="italic text-gold-300">{currentMeta.label}</span>
            </h1>
          </div>

          <button
            type="button"
            onClick={() => refresh(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 self-start rounded-full border border-gold-400/35 bg-ocean-900/70 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-gold-300 transition hover:bg-gold-400 hover:text-ocean-950 disabled:opacity-60 sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>

        <div className="mt-8">
          {activeTab === 'overview' && (
            <AdminOverviewTab overview={overview} onNavigateTab={setActiveTab} />
          )}

          {activeTab === 'users' && (
            <AdminUsersTab
              users={users}
              currentUserId={user?.id || user?._id}
              onToggleActive={async (targetUser) => {
                try {
                  const nextActive = !(targetUser.isActive !== false);
                  await updateUserAdmin(targetUser._id, { isActive: nextActive }, { isDemo });
                  showToast({
                    type: 'success',
                    title: nextActive ? 'Account activated' : 'Account suspended',
                    description: targetUser.email,
                  });
                  refresh(true);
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
                  refresh(true);
                } catch (err) {
                  showToast({ type: 'error', title: 'Could not save destination', description: err.message });
                }
              }}
              onDelete={async (id, name) => {
                try {
                  await deleteDestinationAdmin(id, { isDemo });
                  showToast({ type: 'info', title: `Deleted ${name}` });
                  refresh(true);
                } catch (err) {
                  showToast({ type: 'error', title: 'Delete failed', description: err.message });
                }
              }}
            />
          )}

          {activeTab === 'reviews' && (
            <AdminReviewsTab
              reviews={reviews}
              onDeleteReview={async (id) => {
                try {
                  await deleteReviewAdmin(id, { isDemo });
                  showToast({ type: 'info', title: 'Review removed' });
                  refresh(true);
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
                  refresh(true);
                } catch (err) {
                  showToast({ type: 'error', title: 'Coupon creation failed', description: err.message });
                }
              }}
              onToggleCoupon={async (id) => {
                try {
                  await toggleCouponAdmin(id, { isDemo });
                  refresh(true);
                } catch (err) {
                  showToast({ type: 'error', title: 'Update failed', description: err.message });
                }
              }}
              onDeleteCoupon={async (id) => {
                try {
                  await deleteCouponAdmin(id, { isDemo });
                  showToast({ type: 'info', title: 'Coupon deleted' });
                  refresh(true);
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
      </div>
    </div>
  );
}
