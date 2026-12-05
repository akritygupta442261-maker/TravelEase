import Coupon from '../models/Coupon.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, orderAmount } = req.body;
  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });

  if (!coupon) throw new ApiError(404, 'Coupon code not found or inactive');
  if (coupon.expiresAt < new Date()) throw new ApiError(400, 'This coupon has expired');
  if (coupon.usedCount >= coupon.usageLimit) throw new ApiError(400, 'Coupon usage limit reached');
  if (orderAmount < coupon.minOrderAmount) {
    throw new ApiError(
      400,
      `Minimum order amount of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for this coupon`
    );
  }

  let discountAmount =
    coupon.discountType === 'percent'
      ? Math.round((orderAmount * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maxDiscountAmount) discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
  discountAmount = Math.min(discountAmount, orderAmount);

  sendSuccess(res, {
    message: 'Coupon applied successfully',
    data: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
    },
  });
});

export const listActiveCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({ isActive: true, expiresAt: { $gte: new Date() } })
    .select('code description discountType discountValue minOrderAmount expiresAt')
    .lean();

  sendSuccess(res, { message: 'Active coupons retrieved', data: coupons });
});
