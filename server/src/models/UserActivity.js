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
        'payment_completed',
        'payment_failed',
      ],
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['destination', 'package', 'booking', 'search', 'auth', 'other'],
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
