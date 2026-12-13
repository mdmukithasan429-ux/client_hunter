import { z } from 'zod';

/** POST /auth/register */
export const registerSchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});

/** POST /auth/login */
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

/** POST /auth/forgot-password */
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
});

/** POST /auth/reset-password */
export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Invalid reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});

/** POST /subscriptions/request */
export const subscriptionRequestSchema = z.object({
  transactionId: z.string().trim().min(3, 'Transaction ID must be at least 3 characters long'),
  paymentMethod: z.enum(['bkash', 'nagad', 'gateway']),
  plan: z.enum(['PRO', 'ENTERPRISE']),
  // Optional override; when absent the server uses the plan's default price.
  amount: z.number().positive().optional(),
});

/** PATCH /subscriptions/admin/:id */
export const adminActionSchema = z.object({
  action: z.enum(['approve', 'reject']),
});
