import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';

function signToken(userId, role) {
  return jwt.sign({ id: userId, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    avatar: user.avatar || '',
    bio: user.bio || '',
    preferredCurrency: user.preferredCurrency || 'INR',
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: password,
    role: 'user',
    lastLoginAt: new Date(),
  });

  await logUserActivity({
    user,
    type: 'register',
    targetType: 'auth',
    targetName: user.name,
    metadata: { role: 'user' },
  });

  const token = signToken(user._id, user.role);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully',
    data: { token, user: sanitizeUser(user) },
  });
});

export const adminRegister = asyncHandler(async (req, res) => {
  const { name, email, password, adminAccessCode } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  if (String(adminAccessCode || '').trim() !== env.adminRegistrationKey) {
    throw new ApiError(403, 'Invalid admin registration access code');
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const adminUser = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: password,
    role: 'admin',
    isActive: true,
    lastLoginAt: new Date(),
  });

  const token = signToken(adminUser._id, adminUser.role);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Admin account registered successfully',
    data: { token, user: sanitizeUser(adminUser) },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.isActive === false) {
    throw new ApiError(
      403,
      `This account has been blocked by an administrator.${
        user.blockedReason ? ` Reason: ${user.blockedReason}` : ''
      }`
    );
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  await logUserActivity({
    user,
    type: 'login',
    targetType: 'auth',
    targetName: user.name,
    metadata: { role: user.role },
  });

  const token = signToken(user._id, user.role);
  sendSuccess(res, {
    message: 'Signed in successfully',
    data: { token, user: sanitizeUser(user) },
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid admin credentials');
  }
  if (user.role !== 'admin') {
    throw new ApiError(403, 'Admin privileges are required to sign in here');
  }
  if (user.isActive === false) {
    throw new ApiError(
      403,
      `This admin account has been blocked.${
        user.blockedReason ? ` Reason: ${user.blockedReason}` : ''
      }`
    );
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  await logUserActivity({
    user,
    type: 'login',
    targetType: 'auth',
    targetName: user.name,
    metadata: { role: 'admin' },
  });

  const token = signToken(user._id, user.role);
  sendSuccess(res, {
    message: 'Admin session authenticated',
    data: { token, user: sanitizeUser(user) },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  sendSuccess(res, { message: 'Logged out successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Profile retrieved', data: sanitizeUser(req.user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'bio', 'preferredCurrency', 'avatar'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  }
  await req.user.save();
  sendSuccess(res, { message: 'Profile updated successfully', data: sanitizeUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.passwordHash = newPassword;
  await user.save();

  const token = signToken(user._id, user.role);
  sendSuccess(res, { message: 'Password updated successfully', data: { token } });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.trim().toLowerCase() });

  if (!user) {
    return sendSuccess(res, {
      message: 'If an account matches that email, reset instructions have been prepared.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const responseData =
    env.nodeEnv === 'development' ? { devResetToken: rawToken, expiresInMinutes: 30 } : null;

  return sendSuccess(res, {
    message: 'If an account matches that email, reset instructions have been prepared.',
    data: responseData,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash');

  if (!user) throw new ApiError(400, 'Reset token is invalid or has expired');

  user.passwordHash = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  const token = signToken(user._id, user.role);
  sendSuccess(res, {
    message: 'Password reset successful',
    data: { token, user: sanitizeUser(user) },
  });
});
