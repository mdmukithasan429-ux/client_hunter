import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma, isDbConnected } from '../config/db';
import { ApiResponse } from '../utils/apiResponse';
import { AppError } from '../utils/appError';
import { hashPassword } from '../utils/password';
import { inMemoryLeadStore } from './lead.controller';
import { PlanType, SubStatus } from '../types';

const createUserSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long').optional(),
  plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional(),
  credits: z.number().int().min(0).optional().default(0),
  isAdmin: z.boolean().optional(),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional(),
  credits: z.number().int().min(0).optional(),
  isAdmin: z.boolean().optional(),
  disabled: z.boolean().optional(),
});

const userSelect = {
  id: true,
  email: true,
  name: true,
  credits: true,
  plan: true,
  subStatus: true,
  subExpiresAt: true,
  isAdmin: true,
  disabled: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { leads: true, subscriptions: true } },
} as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Plan changes keep subscription state consistent (FREE = expired, paid = active 30d if not already). */
function planData(plan: string | undefined, current?: { subStatus: string; subExpiresAt: Date | null }) {
  if (!plan) return {};
  if (plan === PlanType.FREE) {
    return { plan, subStatus: SubStatus.EXPIRED, subExpiresAt: null };
  }
  if (current?.subStatus === SubStatus.ACTIVE && current.subExpiresAt && current.subExpiresAt.getTime() > Date.now()) {
    return { plan };
  }
  return { plan, subStatus: SubStatus.ACTIVE, subExpiresAt: new Date(Date.now() + 30 * MS_PER_DAY) };
}

export class UserController {
  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!isDbConnected) {
        ApiResponse.success(res, {
          message: 'Users retrieved successfully (Local Store)',
          data: [
            {
              id: 'usr_default',
              email: 'client@company.com',
              credits: 500,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              _count: { leads: inMemoryLeadStore.length, subscriptions: 0 },
            },
          ],
        });
        return;
      }

      const q = String(req.query.q ?? '').trim();
      const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '50'), 10) || 50));

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' as const } },
              { name: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {};

      const [total, users] = await Promise.all([
        prisma.user.count({ where }),
        prisma.user.findMany({
          where,
          select: userSelect,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);

      ApiResponse.success(res, {
        message: 'Users retrieved successfully',
        data: users,
        meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      if (!isDbConnected) {
        ApiResponse.success(res, {
          message: 'User retrieved successfully (Local Store)',
          data: {
            id,
            email: 'client@company.com',
            credits: 500,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            _count: { leads: inMemoryLeadStore.length, subscriptions: 0 },
          },
        });
        return;
      }

      const user = await prisma.user.findUnique({ where: { id }, select: userSelect });

      if (!user) {
        throw AppError.notFound(`User with ID ${id} not found`);
      }

      ApiResponse.success(res, {
        message: 'User retrieved successfully',
        data: user,
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, email, password, plan, credits, isAdmin } = createUserSchema.parse(req.body);

      if (!isDbConnected) {
        ApiResponse.created(res, {
          message: 'User created successfully (Local Store)',
          data: {
            id: `usr_${Date.now()}`,
            email,
            name: name ?? null,
            credits,
            plan: plan ?? PlanType.FREE,
            isAdmin: Boolean(isAdmin),
            disabled: false,
            createdAt: new Date().toISOString(),
          },
        });
        return;
      }

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw AppError.conflict('An account with this email already exists.');
      }

      const user = await prisma.user.create({
        data: {
          email,
          name,
          password: password ? await hashPassword(password) : undefined,
          credits,
          isAdmin: Boolean(isAdmin),
          ...planData(plan),
        },
        select: userSelect,
      });

      ApiResponse.created(res, {
        message: 'User created successfully',
        data: user,
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data = updateUserSchema.parse(req.body);
      const isSelf = req.user?.id === id;

      if (isSelf && data.disabled === true) {
        throw AppError.forbidden('You cannot disable your own account.');
      }
      if (isSelf && data.isAdmin === false) {
        throw AppError.forbidden('You cannot remove your own admin access.');
      }

      if (!isDbConnected) {
        ApiResponse.success(res, {
          message: 'User updated successfully (Local Store)',
          data: {
            id,
            email: data.email || 'client@company.com',
            name: data.name ?? null,
            credits: data.credits !== undefined ? data.credits : 500,
            plan: data.plan ?? PlanType.FREE,
            isAdmin: Boolean(data.isAdmin),
            disabled: Boolean(data.disabled),
            updatedAt: new Date().toISOString(),
          },
        });
        return;
      }

      const existing = await prisma.user.findUnique({
        where: { id },
        select: { id: true, subStatus: true, subExpiresAt: true },
      });
      if (!existing) {
        throw AppError.notFound(`User with ID ${id} not found`);
      }

      const { plan, ...rest } = data;
      const user = await prisma.user.update({
        where: { id },
        data: { ...rest, ...planData(plan, existing) },
        select: userSelect,
      });

      ApiResponse.success(res, {
        message: 'User updated successfully',
        data: user,
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      if (req.user?.id === id) {
        throw AppError.forbidden('You cannot delete your own account.');
      }
      if (isDbConnected) {
        const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
        if (!existing) {
          throw AppError.notFound(`User with ID ${id} not found`);
        }
        await prisma.user.delete({ where: { id } });
      }
      ApiResponse.noContent(res);
    } catch (err) {
      next(err);
    }
  }
}
