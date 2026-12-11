import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validate } from '../../middleware/validate';
import { createEventSchema } from './events.schemas';
import { createEventController } from './events.controller';

export const eventsRouter = Router();

eventsRouter.post('/', authenticate, requireAdmin, validate(createEventSchema), createEventController);
