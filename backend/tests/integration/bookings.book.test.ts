import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { createEvent, createUser, futureDate, pastDate, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('POST /api/events/:id/book', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('books tickets, decrements seatsAvailable, and captures decimal totalPrice', async () => {
    const { user } = await createUser();
    const event = await createEvent({ price: '499.50', seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      eventId: event.id,
      tickets: 3,
      totalPrice: 1498.5,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
    });

    const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.seatsAvailable).toBe(7);

    const dbBooking = await prisma.booking.findUnique({ where: { id: res.body.id } });
    expect(dbBooking?.userId).toBe(user.id);
    expect(dbBooking?.eventId).toBe(event.id);
    expect(dbBooking?.tickets).toBe(3);
    expect(Number(dbBooking?.totalPrice)).toBe(1498.5);
    expect(dbBooking?.status).toBe('CONFIRMED');
  });

  it.each([
    { label: 'zero tickets', body: { tickets: 0 } },
    { label: 'negative tickets', body: { tickets: -1 } },
    { label: 'fractional tickets', body: { tickets: 1.5 } },
    { label: 'string tickets', body: { tickets: '2' } },
    { label: 'missing tickets', body: {} },
  ])('returns 400 INVALID_TICKET_COUNT for $label without changing seats', async ({ body }) => {
    const { user } = await createUser();
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TICKET_COUNT');

    const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
    expect(unchanged?.seatsAvailable).toBe(10);
  });

  it('returns 400 NOT_ENOUGH_SEATS when requesting more than available or event is sold out', async () => {
    const { user } = await createUser();
    const token = tokenFor(user);
    const lowSeats = await createEvent({ seatsAvailable: 3 });
    const soldOut = await createEvent({ seatsAvailable: 0 });

    const tooManyRes = await request(app)
      .post(`/api/events/${lowSeats.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 4 });
    const soldOutRes = await request(app)
      .post(`/api/events/${soldOut.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(tooManyRes.status).toBe(400);
    expect(tooManyRes.body.error.code).toBe('NOT_ENOUGH_SEATS');
    expect((await prisma.event.findUnique({ where: { id: lowSeats.id } }))?.seatsAvailable).toBe(3);

    expect(soldOutRes.status).toBe(400);
    expect(soldOutRes.body.error.code).toBe('NOT_ENOUGH_SEATS');
  });

  it('allows booking all remaining seats, leaving seatsAvailable at 0', async () => {
    const { user } = await createUser();
    const event = await createEvent({ seatsAvailable: 4 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ tickets: 4 });

    expect(res.status).toBe(201);
    expect((await prisma.event.findUnique({ where: { id: event.id } }))?.seatsAvailable).toBe(0);
  });

  it('returns 400 EVENT_ALREADY_STARTED for past events without changing seats', async () => {
    const { user } = await createUser();
    const pastEvent = await createEvent({ dateTime: pastDate(1), seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect((await prisma.event.findUnique({ where: { id: pastEvent.id } }))?.seatsAvailable).toBe(
      10,
    );
  });

  it('returns 404 for unknown event and 401 without token', async () => {
    const { user } = await createUser();
    const event = await createEvent({ dateTime: futureDate(5) });

    const noAuth = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    const notFound = await request(app)
      .post('/api/events/00000000-0000-4000-8000-000000000000/book')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ tickets: 1 });

    expect(noAuth.status).toBe(401);
    expect(notFound.status).toBe(404);
  });

  it('prevents overselling under concurrent booking requests', async () => {
    const { user: u1 } = await createUser();
    const { user: u2 } = await createUser();
    const { user: u3 } = await createUser();
    const event = await createEvent({ seatsAvailable: 5 });

    const responses = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenFor(u1)}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenFor(u2)}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenFor(u3)}`)
        .send({ tickets: 2 }),
    ]);

    const succeeded = responses.filter((r) => r.status === 201);
    const rejected = responses.filter((r) => r.status === 400);

    expect(succeeded).toHaveLength(2);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].body.error.code).toBe('NOT_ENOUGH_SEATS');

    const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(finalEvent?.seatsAvailable).toBe(1);
  });
});
