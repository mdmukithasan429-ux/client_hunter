import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { ApiResponse } from '../utils/apiResponse';
import { AppError } from '../utils/appError';
import { syncExpiredSubscription } from '../middleware/auth.middleware';
import { subscriptionRequestSchema, adminActionSchema } from '../validations/auth';
import { SubscriptionStatus, SubStatus } from '../types';

const SUBSCRIPTION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Default prices (BDT) used when a request does not supply an amount. */
const PLAN_AMOUNTS: Record<'PRO' | 'ENTERPRISE', number> = {
  PRO: 999,
  ENTERPRISE: 1999,
};

function daysRemaining(expiresAt: Date | null | undefined): number {
  if (!expiresAt) return 0;
  const ms = expiresAt.getTime() - Date.now();
  return ms <= 0 ? 0 : Math.ceil(ms / MS_PER_DAY);
}

export class SubscriptionController {
  /** Submit a payment transaction for admin review. */
  static async request(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { transactionId, paymentMethod, plan, amount } = subscriptionRequestSchema.parse(req.body);
      const userId = req.user!.id;

      const existing = await prisma.subscription.findUnique({ where: { transactionId } });
      if (existing) {
        throw AppError.conflict(
          'This transaction ID has already been submitted. Please contact support if this is a mistake.'
        );
      }

      const subscription = await prisma.subscription.create({
        data: {
          userId,
          plan,
          amount: amount ?? PLAN_AMOUNTS[plan],
          paymentMethod,
          transactionId,
          status: SubscriptionStatus.PENDING,
        },
      });

      // In production this would enqueue a notification to the admin channel.
      console.log(
        `[admin-notify] New subscription request ${subscription.id} from ${req.user!.email} ` +
          `(${plan} via ${paymentMethod}, trx=${transactionId}). Review at PATCH /subscriptions/admin/${subscription.id}`
      );

      ApiResponse.created(res, {
        message: 'Subscription request submitted. Awaiting admin approval.',
        data: subscription,
      });
    } catch (err) {
      next(err);
    }
  }

  /** Current plan/status plus the user's complete request history. */
  static async status(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user!;
      const current = await syncExpiredSubscription(user);

      const history = await prisma.subscription.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      });

      ApiResponse.success(res, {
        message: 'Subscription status retrieved successfully.',
        data: {
          plan: current.plan,
          subStatus: current.subStatus,
          subExpiresAt: current.subExpiresAt,
          remainingDays: daysRemaining(current.subExpiresAt),
          history,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Approve or reject a request. Guarded by requireAdmin (ADMIN_EMAILS
   * allowlist; any-authenticated fallback only when the allowlist is unset).
   */
  static async adminApprove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { id } = req.params;
      const { action } = adminActionSchema.parse(req.body);

      const subscription = await prisma.subscription.findUnique({ where: { id } });
      if (!subscription) {
        throw AppError.notFound(`Subscription with ID ${id} not found.`);
      }
      if (subscription.status !== SubscriptionStatus.PENDING) {
        throw AppError.conflict(
          `Subscription is already ${subscription.status.toLowerCase()} and cannot be processed again.`
        );
      }

      if (action === 'approve') {
        const expiresAt = new Date(Date.now() + SUBSCRIPTION_DAYS * MS_PER_DAY);

        const [updatedSubscription, updatedUser] = await prisma.$transaction([
          prisma.subscription.update({
            where: { id },
            data: {
              status: SubscriptionStatus.ACTIVE,
              startsAt: new Date(),
              expiresAt,
            },
          }),
          prisma.user.update({
            where: { id: subscription.userId },
            data: {
              plan: subscription.plan,
              subStatus: SubStatus.ACTIVE,
              subExpiresAt: expiresAt,
            },
          }),
        ]);

        ApiResponse.success(res, {
          message: 'Subscription approved and activated for 30 days.',
          data: {
            subscription: updatedSubscription,
            user: {
              id: updatedUser.id,
              plan: updatedUser.plan,
              subStatus: updatedUser.subStatus,
              subExpiresAt: updatedUser.subExpiresAt,
            },
          },
        });
        return;
      }

      const updatedSubscription = await prisma.subscription.update({
        where: { id },
        data: { status: SubscriptionStatus.REJECTED },
      });

      ApiResponse.success(res, {
        message: 'Subscription request rejected.',
        data: { subscription: updatedSubscription, user: null },
      });
    } catch (err) {
      next(err);
    }
  }

  /** List every subscription request (admin view). */
  static async adminList(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const subscriptions = await prisma.subscription.findMany({
        include: { user: { select: { id: true, email: true, name: true, plan: true } } },
        orderBy: { createdAt: 'desc' },
      });

      ApiResponse.success(res, {
        message: 'Subscriptions retrieved successfully.',
        data: subscriptions,
      });
    } catch (err) {
      next(err);
    }
  }
}
