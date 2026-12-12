import { EventCategory } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createEvent, createUser, futureDate, pastDate, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('GET /api/events/search', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  async function seedSearchEvents() {
    await createEvent({
      code: 'PAST-ROCK',
      name: 'Past Rock Show',
      venue: 'Phoenix Arena',
      category: EventCategory.CONCERT,
      dateTime: pastDate(3),
      price: '500.00',
    });
    await createEvent({
      code: 'ROCK-01',
      name: 'Rock Night',
      venue: 'Phoenix Arena, Mumbai',
      category: EventCategory.CONCERT,
      dateTime: futureDate(5),
      price: '1200.00',
    });
    await createEvent({
      code: 'TECH-01',
      name: 'TypeScript Conf',
      venue: 'BIEC Hall, Bengaluru',
      category: EventCategory.CONFERENCE,
      dateTime: futureDate(10),
      price: '3000.00',
    });
    await createEvent({
      code: 'SPRT-01',
      name: 'Cricket Finals',
      venue: 'Wankhede Stadium, Mumbai',
      category: EventCategory.SPORTS,
      dateTime: futureDate(15),
      price: '2000.00',
    });
    await createEvent({
      code: 'THTR-01',
      name: 'Classic Theatre',
      venue: 'Prithvi Theatre, Mumbai',
      category: EventCategory.THEATRE,
      dateTime: futureDate(20),
      price: '800.00',
    });
  }

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/events/search');
    expect(res.status).toBe(401);
  });

  it('filters by name (partial, case-insensitive) and excludes past events', async () => {
    const { user } = await createUser();
    await seedSearchEvents();

    const res = await request(app)
      .get('/api/events/search?name=rock')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['ROCK-01']);
  });

  it('filters by venue (partial, case-insensitive)', async () => {
    const { user } = await createUser();
    await seedSearchEvents();

    const res = await request(app)
      .get('/api/events/search?venue=mumbai')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual([
      'ROCK-01',
      'SPRT-01',
      'THTR-01',
    ]);
  });

  it('filters by category (case-insensitive)', async () => {
    const { user } = await createUser();
    await seedSearchEvents();

    const lowerRes = await request(app)
      .get('/api/events/search?category=concert')
      .set('Authorization', `Bearer ${tokenFor(user)}`);
    const upperRes = await request(app)
      .get('/api/events/search?category=CONFERENCE')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(lowerRes.status).toBe(200);
    expect(lowerRes.body.map((e: { code: string }) => e.code)).toEqual(['ROCK-01']);
    expect(upperRes.status).toBe(200);
    expect(upperRes.body.map((e: { code: string }) => e.code)).toEqual(['TECH-01']);
  });

  it('filters by dateFrom, dateTo, and inclusive date range', async () => {
    const { user } = await createUser();
    await seedSearchEvents();
    const token = tokenFor(user);

    const from = futureDate(8).toISOString();
    const to = futureDate(16).toISOString();

    const fromOnly = await request(app)
      .get(`/api/events/search?dateFrom=${encodeURIComponent(from)}`)
      .set('Authorization', `Bearer ${token}`);
    const toOnly = await request(app)
      .get(`/api/events/search?dateTo=${encodeURIComponent(to)}`)
      .set('Authorization', `Bearer ${token}`);
    const both = await request(app)
      .get(`/api/events/search?dateFrom=${encodeURIComponent(from)}&dateTo=${encodeURIComponent(to)}`)
      .set('Authorization', `Bearer ${token}`);

    expect(fromOnly.status).toBe(200);
    expect(fromOnly.body.map((e: { code: string }) => e.code)).toEqual([
      'TECH-01',
      'SPRT-01',
      'THTR-01',
    ]);
    expect(toOnly.status).toBe(200);
    expect(toOnly.body.map((e: { code: string }) => e.code)).toEqual([
      'ROCK-01',
      'TECH-01',
      'SPRT-01',
    ]);
    expect(both.status).toBe(200);
    expect(both.body.map((e: { code: string }) => e.code)).toEqual(['TECH-01', 'SPRT-01']);
  });

  it('filters by minPrice, maxPrice, and inclusive price range', async () => {
    const { user } = await createUser();
    await seedSearchEvents();
    const token = tokenFor(user);

    const minOnly = await request(app)
      .get('/api/events/search?minPrice=2000')
      .set('Authorization', `Bearer ${token}`);
    const maxOnly = await request(app)
      .get('/api/events/search?maxPrice=1200')
      .set('Authorization', `Bearer ${token}`);
    const both = await request(app)
      .get('/api/events/search?minPrice=1000&maxPrice=2500')
      .set('Authorization', `Bearer ${token}`);

    expect(minOnly.status).toBe(200);
    expect(minOnly.body.map((e: { code: string }) => e.code)).toEqual(['TECH-01', 'SPRT-01']);
    expect(maxOnly.status).toBe(200);
    expect(maxOnly.body.map((e: { code: string }) => e.code)).toEqual(['ROCK-01', 'THTR-01']);
    expect(both.status).toBe(200);
    expect(both.body.map((e: { code: string }) => e.code)).toEqual(['ROCK-01', 'SPRT-01']);
  });

  it('combines multiple filters with AND and returns all upcoming when no filters given', async () => {
    const { user } = await createUser();
    await seedSearchEvents();
    const token = tokenFor(user);

    const combined = await request(app)
      .get('/api/events/search?venue=mumbai&minPrice=1000&maxPrice=1500')
      .set('Authorization', `Bearer ${token}`);
    expect(combined.status).toBe(200);
    expect(combined.body.map((e: { code: string }) => e.code)).toEqual(['ROCK-01']);

    const allUpcoming = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${token}`);
    expect(allUpcoming.status).toBe(200);
    expect(allUpcoming.body.map((e: { code: string }) => e.code)).toEqual([
      'ROCK-01',
      'TECH-01',
      'SPRT-01',
      'THTR-01',
    ]);
  });

  it.each([
    { label: 'invalid category', query: 'category=INVALID' },
    { label: 'invalid dateFrom', query: 'dateFrom=not-a-date' },
    { label: 'invalid dateTo', query: 'dateTo=not-a-date' },
    { label: 'minPrice > maxPrice', query: 'minPrice=2000&maxPrice=1000' },
    {
      label: 'dateFrom > dateTo',
      query: `dateFrom=${encodeURIComponent(futureDate(20).toISOString())}&dateTo=${encodeURIComponent(futureDate(5).toISOString())}`,
    },
  ])('returns 400 VALIDATION_ERROR for $label', async ({ query }) => {
    const { user } = await createUser();

    const res = await request(app)
      .get(`/api/events/search?${query}`)
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
