import request from 'supertest';
import { User } from '@prisma/client';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { createAdmin, createEvent, createUser, pastDate, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('POST /api/bookings/:id/cancel', () => {
  const app = createApp();
  beforeEach(resetDb);
  afterAll(disconnectDb);
  async function booked(existingUser?: User) {
    const user = existingUser ?? (await createUser()).user;
    const event = await createEvent({ seatsAvailable: 8 });
    const booking = await prisma.booking.create({
      data: { userId: user.id, eventId: event.id, tickets: 3, totalPrice: 30 },
    });
    await prisma.event.update({ where: { id: event.id }, data: { seatsAvailable: 5 } });
    return { user, event, booking };
  }
  it('cancels and returns seats to the event', async () => {
    const { user, event, booking } = await booked();
    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(user)}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: 'CANCELLED' });
    expect(res.body.cancelledAt).toEqual(expect.any(String));
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      8,
    );
  });
  it('returns seats once when two cancellations race', async () => {
    const { user, event, booking } = await booked();
    const cancel = () =>
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${tokenFor(user)}`);
    const results = await Promise.all([cancel(), cancel()]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      8,
    );
  });
  it('prevents non-owners, repeated cancellation and cancellation after start', async () => {
    const { user, event, booking } = await booked();
    const { user: stranger } = await createUser();
    const { user: admin } = await createAdmin();
    expect(
      (
        await request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set('Authorization', `Bearer ${tokenFor(stranger)}`)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set('Authorization', `Bearer ${tokenFor(admin)}`)
      ).status,
    ).toBe(403);
    const auth = { Authorization: `Bearer ${tokenFor(user)}` };
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth)).status).toBe(
      200,
    );
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth)).status).toBe(
      409,
    );
    const { booking: lateBooking } = await booked(user);
    await prisma.event.update({
      where: { id: lateBooking.eventId },
      data: { dateTime: pastDate() },
    });
    expect(
      (await request(app).post(`/api/bookings/${lateBooking.id}/cancel`).set(auth)).status,
    ).toBe(400);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      8,
    );
  });
  it('returns 404 for unknown bookings and 401 without a token', async () => {
    expect(
      (await request(app).post('/api/bookings/00000000-0000-4000-8000-000000000000/cancel')).status,
    ).toBe(401);
    const { user } = await createUser();
    expect(
      (
        await request(app)
          .post('/api/bookings/00000000-0000-4000-8000-000000000000/cancel')
          .set('Authorization', `Bearer ${tokenFor(user)}`)
      ).status,
    ).toBe(404);
  });
});
