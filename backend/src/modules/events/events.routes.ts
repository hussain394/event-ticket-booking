import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validate } from '../../middleware/validate';
import { bookTicketsSchema } from '../bookings/bookings.schemas';
import { bookTicketsController } from '../bookings/bookings.controller';
import {
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
  addSeatsSchema,
} from './events.schemas';
import {
  createEventController,
  addSeatsController,
  deleteEventController,
  listUpcomingEventsController,
  listAllEventsController,
  searchEventsController,
  updateEventController,
} from './events.controller';

export const eventsRouter = Router();

eventsRouter.get('/', authenticate, listUpcomingEventsController);
eventsRouter.get('/admin', authenticate, requireAdmin, listAllEventsController);
eventsRouter.get(
  '/search',
  authenticate,
  validate(searchEventsQuerySchema, 'query'),
  searchEventsController,
);
eventsRouter.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createEventSchema),
  createEventController,
);
eventsRouter.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate(eventIdParamSchema, 'params'),
  validate(updateEventSchema),
  updateEventController,
);
eventsRouter.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validate(eventIdParamSchema, 'params'),
  deleteEventController,
);
eventsRouter.post(
  '/:id/book',
  authenticate,
  validate(eventIdParamSchema, 'params'),
  validate(bookTicketsSchema, 'body', 'INVALID_TICKET_COUNT'),
  bookTicketsController,
);
eventsRouter.post(
  '/:id/add-seats',
  authenticate,
  requireAdmin,
  validate(eventIdParamSchema, 'params'),
  validate(addSeatsSchema),
  addSeatsController,
);
