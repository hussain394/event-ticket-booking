import { Booking, BookingStatus } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../utils/AppError';

export interface BookingDto {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
}

function toBookingDto(booking: Booking): BookingDto {
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice.toFixed(2)),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
  };
}

/**
 * Books `tickets` for `userId` on `eventId` inside an atomic transaction.
 * Uses a conditional `updateMany` so concurrent requests cannot oversell seats,
 * and captures `totalPrice = event.price * tickets` at booking time.
 */
export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: number,
): Promise<BookingDto> {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const now = new Date();
    if (event.dateTime.getTime() <= now.getTime()) {
      throw new AppError(
        400,
        'EVENT_ALREADY_STARTED',
        'Cannot book tickets for an event that has already started.',
      );
    }

    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        seatsAvailable: { gte: tickets },
        dateTime: { gt: now },
      },
      data: {
        seatsAvailable: { decrement: tickets },
      },
    });

    if (updated.count === 0) {
      throw new AppError(
        400,
        'NOT_ENOUGH_SEATS',
        `Only ${event.seatsAvailable} seats are available for this event.`,
      );
    }

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.price.mul(tickets),
      },
    });

    return toBookingDto(booking);
  });
}
