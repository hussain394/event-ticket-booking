import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import {
  createAdmin,
  createEvent,
  createUser,
  futureDate,
  pastDate,
  tokenFor,
} from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  describe('PUT /api/events/:id', () => {
    it('partially updates an event as admin and allows keeping its own code', async () => {
      const { user: admin } = await createAdmin();
      const event = await createEvent({ code: 'ROCK-01', name: 'Old Name', price: '1000.00' });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${tokenFor(admin)}`)
        .send({ code: 'rock-01', name: 'New Name', price: 1500 });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe('ROCK-01');
      expect(res.body.name).toBe('New Name');
      expect(res.body.price).toBe(1500);
    });

    it('returns 409 EVENT_CODE_EXISTS when changing code to another event code', async () => {
      const { user: admin } = await createAdmin();
      await createEvent({ code: 'EVT-ONE' });
      const second = await createEvent({ code: 'EVT-TWO' });

      const res = await request(app)
        .put(`/api/events/${second.id}`)
        .set('Authorization', `Bearer ${tokenFor(admin)}`)
        .send({ code: 'evt-one' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('returns 404 EVENT_NOT_FOUND for unknown UUID and 400 for malformed UUID', async () => {
      const { user: admin } = await createAdmin();
      const token = tokenFor(admin);

      const notFound = await request(app)
        .put('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated' });
      const malformed = await request(app)
        .put('/api/events/not-a-uuid')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated' });

      expect(notFound.status).toBe(404);
      expect(notFound.body.error.code).toBe('EVENT_NOT_FOUND');
      expect(malformed.status).toBe(400);
      expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR for invalid fields', async () => {
      const { user: admin } = await createAdmin();
      const event = await createEvent();

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${tokenFor(admin)}`)
        .send({ price: -50, dateTime: pastDate(1).toISOString() });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 401 without token and 403 for normal USER', async () => {
      const { user } = await createUser();
      const event = await createEvent();

      const noAuth = await request(app).put(`/api/events/${event.id}`).send({ name: 'X' });
      const userRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${tokenFor(user)}`)
        .send({ name: 'X' });

      expect(noAuth.status).toBe(401);
      expect(userRes.status).toBe(403);
    });

    it('does not change totalPrice of existing bookings when event price is updated', async () => {
      const { user: admin } = await createAdmin();
      const { user } = await createUser();
      const event = await createEvent({ price: '500.00', dateTime: futureDate(5) });
      const booking = await prisma.booking.create({
        data: {
          userId: user.id,
          eventId: event.id,
          tickets: 2,
          totalPrice: '1000.00',
        },
      });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${tokenFor(admin)}`)
        .send({ price: 900 });

      expect(res.status).toBe(200);
      const updatedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(Number(updatedBooking?.totalPrice)).toBe(1000);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes event and cascades its bookings, returning 204', async () => {
      const { user: admin } = await createAdmin();
      const { user } = await createUser();
      const event = await createEvent();
      const booking = await prisma.booking.create({
        data: {
          userId: user.id,
          eventId: event.id,
          tickets: 2,
          totalPrice: '1998.00',
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${tokenFor(admin)}`);

      expect(res.status).toBe(204);
      expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
      expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toBeNull();
    });

    it('returns 404 EVENT_NOT_FOUND for unknown id, 403 for USER, 401 without token', async () => {
      const { user } = await createUser();
      const { user: admin } = await createAdmin();
      const event = await createEvent();

      const noAuth = await request(app).delete(`/api/events/${event.id}`);
      const userRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${tokenFor(user)}`);
      const notFound = await request(app)
        .delete('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${tokenFor(admin)}`);

      expect(noAuth.status).toBe(401);
      expect(userRes.status).toBe(403);
      expect(notFound.status).toBe(404);
      expect(notFound.body.error.code).toBe('EVENT_NOT_FOUND');
    });
  });
});
