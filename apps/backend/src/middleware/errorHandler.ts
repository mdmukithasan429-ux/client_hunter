import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError';
import { env } from '../config/env';

export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  // 1. Handled AppError (Custom Operational Errors)
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      status: err.status,
      message: err.message,
      details: err.details ?? null,
      ...(env.isDev && { stack: err.stack }),
    });
    return;
  }

  // 2. Zod Validation Errors
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      status: 'fail',
      message: 'Validation failed',
      errors: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
      ...(env.isDev && { stack: err.stack }),
    });
    return;
  }

  // 2b. Malformed JSON body (body-parser SyntaxError) -> 400, not 500
  const anyErr = err as any;
  if (
    (err instanceof SyntaxError && (err as any).status === 400) ||
    anyErr?.type === 'entity.parse.failed' ||
    anyErr?.type === 'entity.too.large'
  ) {
    const tooLarge = anyErr?.type === 'entity.too.large';
    res.status(tooLarge ? 413 : 400).json({
      success: false,
      status: 'fail',
      message: tooLarge ? 'Request body is too large.' : 'Malformed JSON in request body.',
    });
    return;
  }

  // 3. Prisma Known Database Request Errors (duck-typed for Prisma v5/v7 compatibility)
  if (anyErr && typeof anyErr === 'object' && typeof anyErr.code === 'string' && /^P\d{4}$/.test(anyErr.code)) {
    if (anyErr.code === 'P2002') {
      const target = (anyErr.meta?.target as string[])?.join(', ') || 'field';
      res.status(409).json({
        success: false,
        status: 'fail',
        message: `Unique constraint violation on ${target}. This record already exists.`,
        code: anyErr.code,
      });
      return;
    }

    if (anyErr.code === 'P2025') {
      res.status(404).json({
        success: false,
        status: 'fail',
        message: 'Record not found in database.',
        code: anyErr.code,
      });
      return;
    }

    if (anyErr.code === 'P2003') {
      res.status(400).json({
        success: false,
        status: 'fail',
        message: 'Foreign key constraint failed. Related record does not exist.',
        code: anyErr.code,
      });
      return;
    }

    res.status(400).json({
      success: false,
      status: 'fail',
      message: `Database query error: ${err.message}`,
      code: anyErr.code,
      ...(env.isDev && { stack: err.stack }),
    });
    return;
  }

  // 4. Prisma Validation Errors
  if (anyErr?.name === 'PrismaClientValidationError') {
    res.status(400).json({
      success: false,
      status: 'fail',
      message: 'Invalid data provided for database operation.',
      ...(env.isDev && { details: err.message }),
    });
    return;
  }

  // 5. Unhandled / Unexpected Server Errors (500)
  console.error('[error] Unhandled Internal Error:', err);

  res.status(500).json({
    success: false,
    status: 'error',
    message: env.isProd ? 'An unexpected internal server error occurred.' : err.message,
    ...(env.isDev && { stack: err.stack }),
  });
}
