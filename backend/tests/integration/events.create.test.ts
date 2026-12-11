import request from 'supertest';
import { createApp } from '../../src/app';
import { createAdmin, createUser, futureDate, pastDate, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('POST /api/events', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  const validPayload = () => ({
    code: 'rock-01',
    name: 'Rock Night Live',
    venue: 'Phoenix Arena',
    category: 'CONCERT',
    dateTime: futureDate(10).toISOString(),
    price: 1499.5,
    seatsAvailable: 100,
  });

  it('creates an event as admin with uppercased code and consistent numeric price', async () => {
    const { user: admin } = await createAdmin();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send(validPayload());

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      code: 'ROCK-01',
      name: 'Rock Night Live',
      venue: 'Phoenix Arena',
      category: 'CONCERT',
      dateTime: expect.any(String),
      price: 1499.5,
      seatsAvailable: 100,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('returns 401 without token', async () => {
    const res = await request(app).post('/api/events').send(validPayload());
    expect(res.status).toBe(401);
  });

  it('returns 403 FORBIDDEN for normal USER', async () => {
    const { user } = await createUser();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send(validPayload());

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 409 EVENT_CODE_EXISTS when code already exists (case-insensitive)', async () => {
    const { user: admin } = await createAdmin();
    const token = tokenFor(admin);

    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validPayload(), code: 'rock-01' });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validPayload(), code: 'ROCK-01' });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('EVENT_CODE_EXISTS');
  });

  it.each([
    { label: 'missing name', patch: { name: undefined } },
    { label: 'invalid category', patch: { category: 'FESTIVAL' } },
    { label: 'invalid date', patch: { dateTime: 'not-a-date' } },
    { label: 'past date', patch: { dateTime: pastDate(2).toISOString() } },
    { label: 'negative price', patch: { price: -10 } },
    { label: 'negative seats', patch: { seatsAvailable: -1 } },
    { label: 'non-integer seats', patch: { seatsAvailable: 12.5 } },
  ])('returns 400 VALIDATION_ERROR for $label', async ({ patch }) => {
    const { user: admin } = await createAdmin();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ ...validPayload(), ...patch });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
