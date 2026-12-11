import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    phone: { type: String, trim: true, default: '' },
    avatar: { type: String, default: '' },
    bio: { type: String, maxlength: 300, default: '' },
    preferredCurrency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP'],
      default: 'INR',
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    lastLoginAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    blockedAt: { type: Date, default: null },
    blockedReason: { type: String, trim: true, maxlength: 300, default: '' },
    blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('passwordHash')) return next();
  if (/^\$2[aby]\$\d{2}\$.{53}$/.test(this.passwordHash || '')) return next();
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  const hash = this.passwordHash || this.get?.('password');
  if (!hash || !candidate) return false;
  if (/^\$2[aby]\$\d{2}\$/.test(hash)) {
    return bcrypt.compare(candidate, hash);
  }
  return false;
};

const User = mongoose.model('User', userSchema);
export default User;
