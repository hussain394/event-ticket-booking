import { NextFunction, Request, Response } from 'express';
import * as bookingsService from './bookings.service';
import { BookTicketsInput } from './bookings.schemas';

export async function listMyBookingsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.status(200).json(await bookingsService.listMyBookings(req.user!.id));
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res
      .status(200)
      .json(await bookingsService.cancelBooking(req.user!.id, req.params.id as string));
  } catch (err) {
    next(err);
  }
}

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
