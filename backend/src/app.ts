import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { authRouter } from './modules/auth/auth.routes';
import { eventsRouter } from './modules/events/events.routes';
import { errorHandler } from './middleware/errorHandler';
import { bookingsRouter } from './modules/bookings/bookings.routes';
import { AppError } from './utils/AppError';

/**
 * Builds and configures the Express application without starting the HTTP server,
 * allowing integration tests to exercise routes directly via Supertest.
 */
export function createApp(): Express {
  const app = express();
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);

  app.use(helmet());
  app.use(cors({ origin: allowedOrigins }));
  app.use(express.json({ limit: '100kb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/bookings', bookingsRouter);

  app.use((_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Route not found.')));

  app.use(errorHandler);

  return app;
}
