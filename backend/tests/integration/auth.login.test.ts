import jwt, { JwtPayload } from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { disconnectDb, resetDb } from '../setup/testDb';
import { createUser } from '../setup/factories';

describe('POST /api/auth/login', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('returns 200 with user and JWT containing sub, role, and exp', async () => {
    const { user, password } = await createUser({
      name: 'Login User',
      email: 'login@test.dev',
      password: 'Password@123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: '  LOGIN@test.dev ',
      password,
    });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.token).toEqual(expect.any(String));

    const decoded = jwt.decode(res.body.token) as JwtPayload;
    expect(decoded.sub).toBe(user.id);
    expect(decoded.role).toBe(user.role);
    expect(typeof decoded.exp).toBe('number');
  });

  it('returns 401 INVALID_CREDENTIALS with identical message for wrong password and unknown email', async () => {
    const { user } = await createUser({
      email: 'known@test.dev',
      password: 'Password@123',
    });

    const wrongPasswordRes = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: 'WrongPassword@123',
    });

    const unknownEmailRes = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.dev',
      password: 'Password@123',
    });

    expect(wrongPasswordRes.status).toBe(401);
    expect(wrongPasswordRes.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmailRes.status).toBe(401);
    expect(unknownEmailRes.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPasswordRes.body.error.message).toBe(unknownEmailRes.body.error.message);
  });

  it.each([
    { label: 'missing email', payload: { password: 'Password@123' } },
    { label: 'missing password', payload: { email: 'a@b.com' } },
    { label: 'empty body', payload: {} },
  ])('returns 400 VALIDATION_ERROR for $label', async ({ payload }) => {
    const res = await request(app).post('/api/auth/login').send(payload);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
