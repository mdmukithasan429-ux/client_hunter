import { z } from 'zod';

/**
 * Validates a CUID string (Prisma default cuid() id)
 */
export const cuidSchema = z.string().cuid('Invalid ID format');
