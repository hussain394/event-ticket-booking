import request from 'supertest';
import { createApp } from '../../src/app';
import { createEvent, createUser, futureDate, pastDate, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('GET /api/events', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('returns empty array when no upcoming events exist', async () => {
    const { user } = await createUser();
    await createEvent({ code: 'PAST-01', dateTime: pastDate(2) });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns only future events sorted ascending by date, including sold-out future events', async () => {
    const { user } = await createUser();
    await createEvent({ code: 'PAST-01', dateTime: pastDate(1) });
    await createEvent({ code: 'FUT-LATE', dateTime: futureDate(14), seatsAvailable: 20 });
    await createEvent({ code: 'FUT-SOON', dateTime: futureDate(3), seatsAvailable: 10 });
    await createEvent({ code: 'FUT-SOLD', dateTime: futureDate(7), seatsAvailable: 0 });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual([
      'FUT-SOON',
      'FUT-SOLD',
      'FUT-LATE',
    ]);
  });
});
