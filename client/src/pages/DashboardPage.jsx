import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, CalendarCheck, Compass, Heart, KeyRound, MessageSquare, Settings, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { DESTINATIONS } from '../data/catalogData';
import { cancelBookingRecord, fetchMyBookings } from '../services/bookingService';
import { fetchMyDestinationsActivity, removeMyDestinationActivity } from '../services/activityService';
import { fetchMyReviews, removeReview } from '../services/reviewService';
import DestinationCard from '../components/DestinationCard';
import DashboardBookingSections, { isConfirmedPaidBooking, isSavedPendingBooking } from '../components/DashboardBookingSections';
import DashboardMyDestinations from '../components/DashboardMyDestinations';
import ReviewCard from '../components/ReviewCard';
import Modal from '../components/Modal';

const TABS = [
  { id: 'overview', label: 'Overview & Wishlist', icon: Heart },
  { id: 'saved-bookings', label: 'My Saved Bookings', icon: Bookmark },
  { id: 'bookings', label: 'Trips & Bookings', icon: CalendarCheck },
  { id: 'destinations', label: 'My Destinations', icon: Compass },
  { id: 'reviews', label: 'My Reviews', icon: MessageSquare },
  { id: 'settings', label: 'Profile & Security', icon: Settings },
];

const VALID_TABS = new Set(TABS.map((t) => t.id));

export default function DashboardPage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { savedIds } = useWishlist();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab');
  const activeTab = paramTab && VALID_TABS.has(paramTab) ? paramTab : 'overview';
  const setActiveTab = (nextTab) => {
    if (!VALID_TABS.has(nextTab)) return;
    setSearchParams({ tab: nextTab });
  };

  const isDemo = Boolean(user?.isDemoSession);
  const [bookings, setBookings] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [destActivity, setDestActivity] = useState({
    recentlyViewed: [],
    savedDestinations: [],
    packageSelected: [],
    bookedDestinations: [],
  });
  const [loadingDestActivity, setLoadingDestActivity] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    preferredCurrency: user?.preferredCurrency || 'INR',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  const savedDestinations = DESTINATIONS.filter((d) => savedIds.includes(d.id));

  const refreshDestinationActivity = useCallback(
    async (currentBookings) => {
      try {
        const data = await fetchMyDestinationsActivity({
          savedIds,
          bookings: currentBookings,
          isDemo,
        });
        setDestActivity(data);
      } catch {
        // Keep current activity state
      } finally {
        setLoadingDestActivity(false);
      }
    },
    [savedIds, isDemo]
  );

  useEffect(() => {
    let active = true;
    fetchMyBookings({ isDemo })
      .then((list) => {
        if (active) {
          setBookings(list);
          refreshDestinationActivity(list);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingBookings(false);
      });
    fetchMyReviews({ isDemo, userId: user?.id }).then((list) => { if (active) setMyReviews(list); }).catch(() => {});
    return () => { active = false; };
  }, [isDemo, user?.id, refreshDestinationActivity]);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      showToast({ type: 'success', title: 'Profile updated', description: 'Your traveler preferences have been saved.' });
    } catch (err) {
      showToast({ type: 'error', title: 'Update failed', description: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (event) => {
    event.preventDefault();
    if (isDemo) {
      showToast({ type: 'info', title: 'Demo Session Active', description: 'Password updates require a live database user.' });
      return;
    }
    setSavingPwd(true);
    try {
      await changePassword(pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '' });
      showToast({ type: 'success', title: 'Password updated' });
    } catch (err) {
      showToast({ type: 'error', title: 'Password change failed', description: err.message });
    } finally {
      setSavingPwd(false);
    }
  };

  const handleConfirmCancel = async (event) => {
    event.preventDefault();
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await cancelBookingRecord(cancelTarget._id, cancelReason, { isDemo });
      setBookings((prev) => prev.map((b) => (b._id === updated._id ? updated : b)));
      setCancelTarget(null);
      setCancelReason('');
      showToast({ type: 'info', title: 'Booking Cancelled', description: `Reference ${updated.bookingCode} updated.` });
    } catch (err) {
      showToast({ type: 'error', title: 'Cancellation blocked', description: err.message });
    } finally {
      setCancelling(false);
    }
  };

  const handleBookingUpdated = (updatedBooking) => {
    if (!updatedBooking?._id) return;
    setBookings((prev) => prev.map((b) => (b._id === updatedBooking._id ? updatedBooking : b)));
  };

  const activeTripsCount = bookings.filter((b) => isSavedPendingBooking(b) || isConfirmedPaidBooking(b)).length;

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="te-container">
        <div className="rounded-3xl bg-ocean-950 p-7 text-ivory-50 shadow-editorial sm:p-9">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold-400/50 bg-ocean-900 font-editorial text-3xl text-gold-300">
                {user?.name?.charAt(0) || 'T'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                    {user?.role === 'admin' ? 'Administrator Account' : 'Concierge Member'}
                  </span>
                  {isDemo && <span className="rounded-full bg-gold-400/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-300">Demo Mode</span>}
                </div>
                <h1 className="mt-1 font-editorial text-3xl font-medium text-white sm:text-4xl">{user?.name}</h1>
                <p className="text-xs text-ivory-200/70">{user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-4 md:border-t-0 md:pt-0">
              <div className="rounded-2xl bg-white/5 px-4 py-3 text-center">
                <p className="font-editorial text-2xl font-semibold text-gold-300">{savedDestinations.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-ivory-200/70">Saved</p>
              </div>
              <div className="rounded-2xl bg-white/5 px-4 py-3 text-center">
                <p className="font-editorial text-2xl font-semibold text-gold-300">{activeTripsCount}</p>
                <p className="text-[10px] uppercase tracking-wider text-ivory-200/70">Trips</p>
              </div>
              <div className="rounded-2xl bg-white/5 px-4 py-3 text-center">
                <p className="font-editorial text-2xl font-semibold text-gold-300">{user?.preferredCurrency || 'INR'}</p>
                <p className="text-[10px] uppercase tracking-wider text-ivory-200/70">Currency</p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-2 border-t border-white/10 pt-5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${active ? 'bg-gold-400 text-ocean-950' : 'border border-white/15 text-ivory-200 hover:bg-white/10'}`}>
                  <Icon className="h-3.5 w-3.5" /> {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10">
          {activeTab === 'overview' && (
            <div className="space-y-12">
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-editorial text-3xl text-ocean-950">Saved Wishlist</h2>
                    <p className="text-sm text-ink-500">Your personal collection of sanctuaries and itineraries.</p>
                  </div>
                  <Link to="/explore" className="rounded-full border border-ocean-900/20 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ocean-950 hover:bg-ocean-900 hover:text-ivory-50">Discover More</Link>
                </div>
                {savedDestinations.length === 0 ? (
                  <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-12 text-center shadow-card">
                    <Sparkles className="mx-auto h-8 w-8 text-gold-500" />
                    <h3 className="mt-3 font-editorial text-3xl text-ocean-950">Your wishlist is waiting</h3>
                    <Link to="/explore" className="mt-5 inline-block rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory-50">Explore Destinations</Link>
                  </div>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {savedDestinations.map((dest, idx) => <DestinationCard key={dest.id} destination={dest} index={idx} />)}
                  </div>
                )}
              </section>

              <DashboardBookingSections
                bookings={bookings}
                loading={loadingBookings}
                isDemo={isDemo}
                onBookingUpdated={handleBookingUpdated}
                onRequestCancel={setCancelTarget}
                onNotify={showToast}
              />
            </div>
          )}

          {activeTab === 'saved-bookings' && (
            <DashboardBookingSections
              bookings={bookings}
              loading={loadingBookings}
              isDemo={isDemo}
              showSaved
              showConfirmed={false}
              onBookingUpdated={handleBookingUpdated}
              onRequestCancel={setCancelTarget}
              onNotify={showToast}
            />
          )}

          {activeTab === 'bookings' && (
            <DashboardBookingSections
              bookings={bookings}
              loading={loadingBookings}
              isDemo={isDemo}
              showPaymentHistory
              onBookingUpdated={handleBookingUpdated}
              onRequestCancel={setCancelTarget}
              onNotify={showToast}
            />
          )}

          {activeTab === 'destinations' && (
            <DashboardMyDestinations
              summary={destActivity}
              loading={loadingDestActivity}
              onRemoveActivity={async (item) => {
                try {
                  await removeMyDestinationActivity(item, { isDemo });
                  await refreshDestinationActivity(bookings);
                  showToast({
                    type: 'info',
                    title: 'Activity Removed',
                    description: `${item.name} removed from your activity list.`,
                  });
                } catch (err) {
                  showToast({
                    type: 'error',
                    title: 'Could not remove activity',
                    description: err.message,
                  });
                }
              }}
            />
          )}

          {activeTab === 'reviews' && (
            <section className="space-y-5">
              <h2 className="font-editorial text-3xl text-ocean-950">My Reviews</h2>
              {myReviews.length === 0 ? (
                <div className="rounded-3xl border border-ink-900/10 bg-ivory-50 p-12 text-center shadow-card">
                  <MessageSquare className="mx-auto h-9 w-9 text-gold-600" />
                  <h3 className="mt-3 font-editorial text-3xl text-ocean-950">No reviews written yet</h3>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {myReviews.map((rev) => (
                    <ReviewCard
                      key={rev._id || rev.id}
                      review={rev}
                      canModify
                      onDelete={async (target) => {
                        await removeReview(target._id || target.id, { isDemo });
                        setMyReviews((prev) => prev.filter((r) => (r._id || r.id) !== (target._id || target.id)));
                        showToast({ type: 'info', title: 'Review deleted' });
                      }}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'settings' && (
            <section className="grid gap-8 lg:grid-cols-12">
              <form onSubmit={handleSaveProfile} className="space-y-5 rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card lg:col-span-7">
                <div className="flex items-center gap-2 border-b border-ink-900/10 pb-4"><User className="h-5 w-5 text-gold-600" /><h2 className="font-editorial text-2xl font-semibold text-ocean-950">Traveler Profile</h2></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-name" className="block text-xs font-semibold text-ink-700">Full Name</label>
                    <input id="prof-name" type="text" required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm focus:outline-none" />
                  </div>
                  <div>
                    <label htmlFor="prof-phone" className="block text-xs font-semibold text-ink-700">Phone Number</label>
                    <input id="prof-phone" type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label htmlFor="prof-currency" className="block text-xs font-semibold text-ink-700">Preferred Currency</label>
                  <select id="prof-currency" value={profileForm.preferredCurrency} onChange={(e) => setProfileForm({ ...profileForm, preferredCurrency: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm focus:outline-none">
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="prof-bio" className="block text-xs font-semibold text-ink-700">Travel Preferences &amp; Bio</label>
                  <textarea id="prof-bio" rows={3} value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm focus:outline-none" />
                </div>
                <button type="submit" disabled={savingProfile} className="rounded-full bg-ocean-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50">{savingProfile ? 'Saving...' : 'Save Preferences'}</button>
              </form>

              <form onSubmit={handleSavePassword} className="space-y-5 rounded-3xl border border-ink-900/10 bg-ivory-50 p-7 shadow-card lg:col-span-5">
                <div className="flex items-center gap-2 border-b border-ink-900/10 pb-4"><KeyRound className="h-5 w-5 text-gold-600" /><h2 className="font-editorial text-2xl font-semibold text-ocean-950">Security &amp; Password</h2></div>
                <div>
                  <label htmlFor="cur-pwd" className="block text-xs font-semibold text-ink-700">Current Password</label>
                  <input id="cur-pwd" type="password" required value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm focus:outline-none" />
                </div>
                <div>
                  <label htmlFor="new-pwd" className="block text-xs font-semibold text-ink-700">New Password</label>
                  <input id="new-pwd" type="password" required minLength={6} value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-ink-900/15 bg-ivory-100 px-4 py-2.5 text-sm focus:outline-none" />
                </div>
                <button type="submit" disabled={savingPwd} className="rounded-full border border-ocean-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ocean-950 hover:bg-ocean-900 hover:text-ivory-50">{savingPwd ? 'Updating...' : 'Update Password'}</button>
              </form>
            </section>
          )}
        </div>
      </div>

      <Modal isOpen={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} subtitle={cancelTarget?.bookingCode} title="Cancel Booking">
        {cancelTarget && (
          <form onSubmit={handleConfirmCancel} className="space-y-4 text-sm text-ink-700">
            <p>Cancel <strong>{cancelTarget.package?.title || cancelTarget.destinationName}</strong> departing on <strong>{cancelTarget.departureDate}</strong>?</p>
            <input type="text" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Reason (optional)" className="w-full rounded-xl border border-ink-900/15 bg-ivory-50 px-3.5 py-2.5 text-sm" />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setCancelTarget(null)} className="rounded-full border border-ink-900/15 px-5 py-2 text-xs font-semibold uppercase tracking-wider">Keep Trip</button>
              <button type="submit" disabled={cancelling} className="rounded-full bg-red-700 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-800">{cancelling ? 'Cancelling...' : 'Confirm Cancellation'}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
