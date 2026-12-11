import { z } from 'zod';

export const createSupportTicketSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required'),
  bookingCode: z.string().trim().max(40).optional().default(''),
  subject: z.string().trim().min(3, 'Subject is required').max(180),
  message: z.string().trim().min(5, 'Please describe your query').max(2500),
  priority: z.enum(['Low', 'Normal', 'High']).optional().default('Normal'),
});

export const supportReplySchema = z.object({
  message: z.string().trim().min(2, 'Reply message cannot be empty').max(2000),
  status: z.enum(['Open', 'In Progress', 'Resolved']).optional(),
});

export const adminSupportStatusSchema = z.object({
  status: z.enum(['Open', 'In Progress', 'Resolved']),
});
