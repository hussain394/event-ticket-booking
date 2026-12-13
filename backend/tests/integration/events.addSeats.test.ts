import request from 'supertest';
import { createApp } from '../../src/app';
import { createAdmin, createEvent, createUser, pastDate, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('POST /api/events/:id/add-seats', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('increases seatsAvailable as admin, including on a sold-out event', async () => {
    const { user: admin } = await createAdmin();
    const token = tokenFor(admin);
    const active = await createEvent({ seatsAvailable: 10 });
    const soldOut = await createEvent({ seatsAvailable: 0 });

    const res1 = await request(app)
      .post(`/api/events/${active.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 50 });
    const res2 = await request(app)
      .post(`/api/events/${soldOut.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 50 });

    expect(res1.status).toBe(200);
    expect(res1.body.seatsAvailable).toBe(60);
    expect(res2.status).toBe(200);
    expect(res2.body.seatsAvailable).toBe(50);
  });

  it.each([
    { label: 'zero seats', body: { seats: 0 } },
    { label: 'negative seats', body: { seats: -5 } },
    { label: 'non-integer seats', body: { seats: 2.5 } },
    { label: 'string seats', body: { seats: '50' } },
    { label: 'missing seats', body: {} },
  ])('returns 400 VALIDATION_ERROR for $label', async ({ body }) => {
    const { user: admin } = await createAdmin();
    const event = await createEvent();

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 EVENT_ALREADY_STARTED when adding seats to a past event', async () => {
    const { user: admin } = await createAdmin();
    const pastEvent = await createEvent({ dateTime: pastDate(2), seatsAvailable: 5 });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/add-seats`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ seats: 20 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('returns 404 for unknown event, 403 for USER, and 401 without token', async () => {
    const { user } = await createUser();
    const { user: admin } = await createAdmin();
    const event = await createEvent();

    const noAuth = await request(app).post(`/api/events/${event.id}/add-seats`).send({ seats: 10 });
    const userRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ seats: 10 });
    const notFound = await request(app)
      .post('/api/events/00000000-0000-4000-8000-000000000000/add-seats')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ seats: 10 });

    expect(noAuth.status).toBe(401);
    expect(userRes.status).toBe(403);
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});
