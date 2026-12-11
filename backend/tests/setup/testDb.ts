import { prisma } from '../../src/db/prisma';

/**
 * Truncates all domain tables in the isolated test database so each test starts clean.
 */
export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Booking", "Event", "User" RESTART IDENTITY CASCADE;',
  );
}

/**
 * Closes the shared PrismaClient connection pool after tests finish.
 */
export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}
