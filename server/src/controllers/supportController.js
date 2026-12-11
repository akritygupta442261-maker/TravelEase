import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import SupportTicket from '../models/SupportTicket.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logUserActivity } from '../utils/activityLogger.js';

function generateTicketCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SUP-${datePart}-${rand}`;
}

async function resolveOptionalUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id).select('_id name email role isActive');
    if (!user || user.isActive === false) return null;
    return user;
  } catch {
    return null;
  }
}

export const createSupportTicket = asyncHandler(async (req, res) => {
  const authUser = await resolveOptionalUser(req);
  const { name, email, bookingCode, subject, message, priority } = req.body;

  const ticket = await SupportTicket.create({
    ticketCode: generateTicketCode(),
    user: authUser?._id || null,
    name: authUser?.name || name,
    email: (authUser?.email || email).toLowerCase(),
    bookingCode: bookingCode ? bookingCode.toUpperCase() : '',
    subject,
    message,
    priority: priority || 'Normal',
    status: 'Open',
  });

  await logUserActivity({
    user: authUser,
    type: 'support_created',
    targetType: 'support',
    targetId: ticket._id,
    targetName: `${ticket.ticketCode} · ${ticket.subject}`,
    metadata: { email: ticket.email, bookingCode: ticket.bookingCode },
  });

  sendSuccess(res, {
    statusCode: 201,
    message: 'Support request submitted',
    data: ticket,
  });
});

export const getMySupportTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find({
    $or: [{ user: req.user._id }, { email: req.user.email }],
  })
    .sort({ updatedAt: -1 })
    .lean();

  sendSuccess(res, { message: 'Support requests retrieved', data: tickets });
});

export const replyToMySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw new ApiError(404, 'Support ticket not found');

  const isOwner =
    (ticket.user && ticket.user.toString() === req.user._id.toString()) ||
    ticket.email === req.user.email;
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Access denied for this support ticket');
  }

  ticket.replies.push({
    senderRole: 'user',
    senderId: req.user._id,
    senderName: req.user.name,
    message: req.body.message,
  });
  ticket.lastRepliedAt = new Date();
  if (ticket.status === 'Resolved') ticket.status = 'In Progress';
  await ticket.save();

  sendSuccess(res, { message: 'Reply added to support ticket', data: ticket });
});
