import { prisma } from '../../db/prisma';
import { AppError } from '../../utils/AppError';
import { BookingDto, calculateTotalPrice, toBookingDto, toMyBookingDto } from './bookings.mapper';

/** Lists a user's bookings newest first, with event details and cancellation eligibility. */
export async function listMyBookings(userId: string) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: {
      event: { select: { name: true, venue: true, dateTime: true, code: true, category: true } },
    },
    orderBy: { bookedAt: 'desc' },
  });
  return bookings.map(toMyBookingDto);
}

/** Cancels only the owner's confirmed booking before its event starts and returns seats once. */
export async function cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
    if (!booking) throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    if (booking.userId !== userId)
      throw new AppError(403, 'NOT_BOOKING_OWNER', 'You can only cancel your own booking.');
    if (booking.status === 'CANCELLED')
      throw new AppError(
        409,
        'BOOKING_ALREADY_CANCELLED',
        'This booking has already been cancelled.',
      );
    if (booking.event.dateTime <= new Date())
      throw new AppError(
        400,
        'EVENT_ALREADY_STARTED',
        'Cannot cancel after the event has started.',
      );

    const changed = await tx.booking.updateMany({
      where: { id: bookingId, userId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
    if (changed.count === 0)
      throw new AppError(
        409,
        'BOOKING_ALREADY_CANCELLED',
        'This booking has already been cancelled.',
      );
    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });
    const updated = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    return toBookingDto(updated);
  });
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
        totalPrice: calculateTotalPrice(event.price, tickets),
      },
    });

    return toBookingDto(booking);
  });
}
