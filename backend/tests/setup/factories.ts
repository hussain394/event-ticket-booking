import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Event, EventCategory, Prisma, Role, User } from '@prisma/client';
import { prisma } from '../../src/db/prisma';
import { env } from '../../src/config/env';

let sequence = 0;
function nextSeq(): number {
  sequence += 1;
  return sequence;
}

export function futureDate(days = 7): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

export function pastDate(days = 7): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

export interface CreatedUser {
  user: User;
  password: string;
}

export async function createUser(
  options: {
    name?: string;
    email?: string;
    password?: string;
    role?: Role;
  } = {},
): Promise<CreatedUser> {
  const seq = nextSeq();
  const password = options.password ?? 'Password@123';
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name: options.name ?? `Test User ${seq}`,
      email: (options.email ?? `user${seq}@test.dev`).trim().toLowerCase(),
      passwordHash,
      role: options.role ?? Role.USER,
    },
  });

  return { user, password };
}

export async function createAdmin(
  options: {
    name?: string;
    email?: string;
    password?: string;
  } = {},
): Promise<CreatedUser> {
  const seq = nextSeq();
  return createUser({
    name: options.name ?? `Test Admin ${seq}`,
    email: options.email ?? `admin${seq}@test.dev`,
    password: options.password ?? 'Admin@123',
    role: Role.ADMIN,
  });
}

export function tokenFor(user: Pick<User, 'id' | 'role'>): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function createEvent(
  overrides: Partial<Prisma.EventCreateInput> = {},
): Promise<Event> {
  const seq = nextSeq();
  return prisma.event.create({
    data: {
      code: overrides.code ?? `EVT-${String(seq).padStart(4, '0')}`,
      name: overrides.name ?? `Sample Event ${seq}`,
      venue: overrides.venue ?? 'Main Arena',
      category: overrides.category ?? EventCategory.CONCERT,
      dateTime: overrides.dateTime ?? futureDate(7),
      price: overrides.price ?? '999.00',
      seatsAvailable: overrides.seatsAvailable ?? 50,
    },
  });
}
