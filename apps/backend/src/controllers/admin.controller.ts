import { Request, Response, NextFunction } from 'express';
import { prisma, isDbConnected } from '../config/db';
import { ApiResponse } from '../utils/apiResponse';
import { SubscriptionStatus } from '../types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export class AdminController {
  /** Platform overview counters for the Admin dashboard. All routes are admin-guarded by the router. */
  static async stats(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!isDbConnected) {
        ApiResponse.success(res, {
          message: 'Admin stats unavailable while database is offline.',
          data: {
            dbConnected: false,
            users: { total: 0, active: 0, admins: 0, disabled: 0, new7d: 0 },
            leads: { total: 0, verified: 0, saved: 0, new7d: 0 },
            subscriptions: { pending: 0, active: 0, rejected: 0, revenueBdt: 0 },
          },
        });
        return;
      }

      const since7d = new Date(Date.now() - 7 * MS_PER_DAY);
      const [
        usersTotal,
        usersActive,
        usersAdmins,
        usersDisabled,
        usersNew7d,
        leadsTotal,
        leadsVerified,
        leadsSaved,
        leadsNew7d,
        subsPending,
        subsActive,
        subsRejected,
        revenue,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { subStatus: 'ACTIVE' } }),
        prisma.user.count({ where: { isAdmin: true } }),
        prisma.user.count({ where: { disabled: true } }),
        prisma.user.count({ where: { createdAt: { gte: since7d } } }),
        prisma.lead.count(),
        prisma.lead.count({ where: { verificationStatus: 'VERIFIED' } }),
        prisma.lead.count({ where: { saved: true } }),
        prisma.lead.count({ where: { createdAt: { gte: since7d } } }),
        prisma.subscription.count({ where: { status: SubscriptionStatus.PENDING } }),
        prisma.subscription.count({ where: { status: SubscriptionStatus.ACTIVE } }),
        prisma.subscription.count({ where: { status: SubscriptionStatus.REJECTED } }),
        prisma.subscription.aggregate({
          where: { status: SubscriptionStatus.ACTIVE },
          _sum: { amount: true },
        }),
      ]);

      ApiResponse.success(res, {
        message: 'Admin stats retrieved successfully.',
        data: {
          dbConnected: true,
          users: {
            total: usersTotal,
            active: usersActive,
            admins: usersAdmins,
            disabled: usersDisabled,
            new7d: usersNew7d,
          },
          leads: {
            total: leadsTotal,
            verified: leadsVerified,
            saved: leadsSaved,
            new7d: leadsNew7d,
          },
          subscriptions: {
            pending: subsPending,
            active: subsActive,
            rejected: subsRejected,
            revenueBdt: revenue._sum.amount ?? 0,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /** Paginated subscription requests (all statuses, optional ?status= filter) with requester info. */
  static async subscriptions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = String(req.query.status ?? '').trim().toUpperCase();
      const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10) || 20));

      const validStatuses = ['PENDING', 'ACTIVE', 'REJECTED', 'EXPIRED'];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = validStatuses.includes(status) ? { status } : {};

      const [total, subscriptions] = await Promise.all([
        prisma.subscription.count({ where }),
        prisma.subscription.findMany({
          where,
          include: { user: { select: { id: true, email: true, name: true, plan: true } } },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);

      ApiResponse.success(res, {
        message: 'Subscriptions retrieved successfully.',
        data: subscriptions,
        meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      });
    } catch (err) {
      next(err);
    }
  }
}
