import { NextFunction, Request, Response } from 'express';
import * as eventsService from './events.service';
import { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './events.schemas';

export async function addSeatsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const event = await eventsService.addSeats(req.params.id as string, req.body.seats as number);
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
}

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

export async function listAllEventsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.status(200).json(await eventsService.listAllEvents());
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

export async function updateEventController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const event = await eventsService.updateEvent(
      req.params.id as string,
      req.body as UpdateEventInput,
    );
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
}

export async function deleteEventController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await eventsService.deleteEvent(req.params.id as string);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
