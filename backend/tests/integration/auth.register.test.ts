import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { disconnectDb, resetDb } from '../setup/testDb';

describe('POST /api/auth/register', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('registers a new user, hashes password, and returns 201 with user and token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hussain Tinwala',
      email: 'hussain@example.com',
      password: 'Password@123',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Hussain Tinwala',
      email: 'hussain@example.com',
      role: 'USER',
    });
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();

    const dbUser = await prisma.user.findUnique({
      where: { email: 'hussain@example.com' },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe('Password@123');
    expect(await bcrypt.compare('Password@123', dbUser!.passwordHash)).toBe(true);
  });

  it('normalises email (trimmed and lowercased) and rejects duplicate with 409 EMAIL_TAKEN', async () => {
    const first = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: '  Test@Example.COM ',
      password: 'Password@123',
    });
    expect(first.status).toBe(201);
    expect(first.body.user.email).toBe('test@example.com');

    const second = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'test@example.com',
      password: 'Password@123',
    });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('EMAIL_TAKEN');
  });

  it.each([
    { label: 'missing name', payload: { email: 'a@b.com', password: 'Password@123' } },
    { label: 'invalid email', payload: { name: 'Bob', email: 'not-an-email', password: 'Password@123' } },
    { label: 'password < 8 chars', payload: { name: 'Bob', email: 'a@b.com', password: 'short' } },
  ])('returns 400 VALIDATION_ERROR for $label', async ({ payload }) => {
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('ignores client-sent role ADMIN and always creates USER', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@example.com',
      password: 'Password@123',
      role: 'ADMIN',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');

    const dbUser = await prisma.user.findUnique({ where: { email: 'sneaky@example.com' } });
    expect(dbUser?.role).toBe('USER');
  });
});
