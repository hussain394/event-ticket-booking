import { Role } from '@prisma/client';
import { prisma } from '../../src/db/prisma';
import { disconnectDb, resetDb } from './testDb';
import { createAdmin, createEvent, createUser, futureDate, pastDate, tokenFor } from './factories';

describe('Test infrastructure & factories sanity check', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('creates users, admins, JWT tokens, and events in the test DB', async () => {
    const { user } = await createUser({ name: 'Alice', email: 'alice@test.dev' });
    const { user: admin } = await createAdmin();
    const event = await createEvent({ code: 'ROCK-01', seatsAvailable: 25 });

    const fetchedUser = await prisma.user.findUnique({ where: { id: user.id } });
    const fetchedEvent = await prisma.event.findUnique({ where: { id: event.id } });

    expect(fetchedUser?.email).toBe('alice@test.dev');
    expect(fetchedUser?.role).toBe(Role.USER);
    expect(admin.role).toBe(Role.ADMIN);
    expect(fetchedEvent?.code).toBe('ROCK-01');
    expect(fetchedEvent?.seatsAvailable).toBe(25);
    expect(typeof tokenFor(user)).toBe('string');
    expect(futureDate(3).getTime()).toBeGreaterThan(Date.now());
    expect(pastDate(3).getTime()).toBeLessThan(Date.now());
  });
});
