import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validate } from '../../middleware/validate';
import {
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './events.schemas';
import {
  createEventController,
  deleteEventController,
  listUpcomingEventsController,
  searchEventsController,
  updateEventController,
} from './events.controller';

export const eventsRouter = Router();

eventsRouter.get('/', authenticate, listUpcomingEventsController);
eventsRouter.get(
  '/search',
  authenticate,
  validate(searchEventsQuerySchema, 'query'),
  searchEventsController,
);
eventsRouter.post('/', authenticate, requireAdmin, validate(createEventSchema), createEventController);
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
