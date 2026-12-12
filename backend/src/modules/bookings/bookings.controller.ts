import { NextFunction, Request, Response } from 'express';
import * as bookingsService from './bookings.service';
import { BookTicketsInput } from './bookings.schemas';

export async function bookTicketsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { tickets } = req.body as BookTicketsInput;
    const booking = await bookingsService.bookTickets(
      req.user!.id,
      req.params.id as string,
      tickets,
    );
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
}
