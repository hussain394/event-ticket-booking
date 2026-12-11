import { PrismaClient } from '@prisma/client';

/**
 * Shared PrismaClient singleton for database access across services and tests.
 */
export const prisma = new PrismaClient();
