import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { cancelBookingController, listMyBookingsController } from './bookings.controller';
import { eventIdParamSchema } from '../events/events.schemas';
import { validate } from '../../middleware/validate';

export const bookingsRouter = Router();
bookingsRouter.get('/me', authenticate, listMyBookingsController);
bookingsRouter.post(
  '/:id/cancel',
  authenticate,
  validate(eventIdParamSchema, 'params'),
  cancelBookingController,
);
