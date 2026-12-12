import { NextFunction, Request, Response } from 'express';
import * as eventsService from './events.service';
import { CreateEventInput, SearchEventsQuery } from './events.schemas';

export async function createEventController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const event = await eventsService.createEvent(req.body as CreateEventInput);
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
}

export async function listUpcomingEventsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const events = await eventsService.listUpcomingEvents();
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
}

export async function searchEventsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const events = await eventsService.searchEvents(res.locals.query as SearchEventsQuery);
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
}
