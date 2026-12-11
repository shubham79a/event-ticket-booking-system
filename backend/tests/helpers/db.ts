import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

/**
 * Deletes all rows in foreign-key-safe order between integration tests.
 */
export async function resetDb(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
