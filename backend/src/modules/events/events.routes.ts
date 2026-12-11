import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validate } from '../../middleware/validate';
import { createEventSchema } from './events.schemas';
import { createEventController, listUpcomingEventsController } from './events.controller';

export const eventsRouter = Router();

eventsRouter.get('/', authenticate, listUpcomingEventsController);
eventsRouter.post('/', authenticate, requireAdmin, validate(createEventSchema), createEventController);
