import mongoose from 'mongoose';

const userActivitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    userName: { type: String, trim: true, default: 'Guest Traveler' },
    userEmail: { type: String, trim: true, lowercase: true, default: '' },
    sessionId: { type: String, trim: true, default: '', index: true },
    actorRole: {
      type: String,
      enum: ['user', 'admin', 'guest'],
      default: 'user',
      index: true,
    },
    type: {
      type: String,
      enum: [
        'login',
        'register',
        'search',
        'destination_view',
        'package_view',
        'wishlist_add',
        'wishlist_remove',
        'booking_started',
        'booking_created',
        'booking_cancelled',
        'payment_completed',
        'payment_failed',
        'support_created',
        'admin_package_updated',
        'admin_destination_updated',
        'admin_booking_updated',
        'admin_user_updated',
        'admin_user_blocked',
        'admin_user_unblocked',
        'admin_payment_note_updated',
        'admin_review_moderated',
        'admin_support_updated',
        'admin_coupon_updated',
      ],
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['destination', 'package', 'booking', 'search', 'auth', 'support', 'review', 'user', 'coupon', 'payment', 'other'],
      default: 'other',
    },
    targetId: { type: String, trim: true, default: '' },
    targetSlug: { type: String, trim: true, default: '', index: true },
    targetName: { type: String, trim: true, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

userActivitySchema.index({ createdAt: -1, type: 1 });

const UserActivity = mongoose.model('UserActivity', userActivitySchema);
export default UserActivity;
