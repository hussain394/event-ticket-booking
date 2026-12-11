import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { env } from '../../src/config/env';
import { prisma } from '../../src/db/prisma';
import { authenticate } from '../../src/middleware/authenticate';
import { requireAdmin } from '../../src/middleware/requireAdmin';
import { errorHandler } from '../../src/middleware/errorHandler';
import { createAdmin, createUser, tokenFor } from '../setup/factories';
import { disconnectDb, resetDb } from '../setup/testDb';

function buildTestApp() {
  const app = express();
  app.get('/protected', authenticate, (req, res) => {
    res.status(200).json({ user: req.user });
  });
  app.get('/admin-only', authenticate, requireAdmin, (req, res) => {
    res.status(200).json({ user: req.user });
  });
  app.use(errorHandler);
  return app;
}

describe('authenticate & requireAdmin middleware', () => {
  const app = buildTestApp();

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('returns 401 UNAUTHENTICATED when Authorization header is missing', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED for malformed Authorization header', async () => {
    const res = await request(app).get('/protected').set('Authorization', 'Token abc');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED for invalid or expired token', async () => {
    const expired = jwt.sign({ sub: 'some-id', role: 'USER' }, env.JWT_SECRET, {
      expiresIn: -10,
    });

    const invalidRes = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer not.a.valid.jwt');
    const expiredRes = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${expired}`);

    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body.error.code).toBe('UNAUTHENTICATED');
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED when token belongs to a deleted user', async () => {
    const { user } = await createUser();
    const token = tokenFor(user);
    await prisma.user.delete({ where: { id: user.id } });

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('attaches req.user and calls next() for a valid token', async () => {
    const { user } = await createUser();
    const token = tokenFor(user);

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: user.id,
      role: user.role,
    });
  });

  it('requireAdmin returns 403 FORBIDDEN for USER and allows ADMIN', async () => {
    const { user } = await createUser();
    const { user: admin } = await createAdmin();

    const userRes = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${tokenFor(user)}`);
    const adminRes = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(userRes.status).toBe(403);
    expect(userRes.body.error.code).toBe('FORBIDDEN');
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.user).toEqual({
      id: admin.id,
      role: 'ADMIN',
    });
  });
});
