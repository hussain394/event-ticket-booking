import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { createEvent, createUser, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('GET /api/bookings/me', () => {
  const app = createApp();
  beforeEach(resetDb);
  afterAll(disconnectDb);

  it('returns only the current user bookings, with event summary and cancellation eligibility', async () => {
    const { user } = await createUser();
    const { user: other } = await createUser();
    const event = await createEvent();
    const cancelledEvent = await createEvent();
    const otherEvent = await createEvent();
    const ownBooking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: 20,
        bookedAt: new Date(Date.now() - 60_000),
      },
    });
    const latestBooking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: cancelledEvent.id,
        tickets: 1,
        totalPrice: 10,
        status: 'CANCELLED',
        cancelledAt: new Date(),
        bookedAt: new Date(),
      },
    });
    await prisma.booking.create({
      data: { userId: other.id, eventId: otherEvent.id, tickets: 1, totalPrice: 10 },
    });
    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${tokenFor(user)}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((booking: { id: string }) => booking.id)).toEqual([
      latestBooking.id,
      ownBooking.id,
    ]);
    expect(res.body[0]).toMatchObject({
      status: 'CANCELLED',
      canCancel: false,
      event: { name: cancelledEvent.name },
    });
    expect(res.body[1]).toMatchObject({
      id: ownBooking.id,
      status: 'CONFIRMED',
      canCancel: true,
      event: { name: event.name, venue: event.venue, code: event.code, category: event.category },
    });
  });

  it('returns an empty list and requires authentication', async () => {
    const { user } = await createUser();
    expect(
      (
        await request(app)
          .get('/api/bookings/me')
          .set('Authorization', `Bearer ${tokenFor(user)}`)
      ).body,
    ).toEqual([]);
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});
