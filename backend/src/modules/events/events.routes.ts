import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validate } from '../../middleware/validate';
import { createEventSchema, searchEventsQuerySchema } from './events.schemas';
import {
  createEventController,
  listUpcomingEventsController,
  searchEventsController,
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
