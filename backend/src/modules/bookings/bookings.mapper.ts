import { Booking, BookingStatus, Prisma } from '@prisma/client';

export interface BookingDto {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt?: string;
}

export interface MyBookingDto extends Omit<BookingDto, 'cancelledAt'> {
  cancelledAt: string | null;
  canCancel: boolean;
  event: {
    name: string;
    venue: string;
    dateTime: string;
    code: string;
    category: string;
  };
}

/**
 * Computes exact booking total using Prisma Decimal multiplication.
 */
export function calculateTotalPrice(unitPrice: Prisma.Decimal, tickets: number): Prisma.Decimal {
  return unitPrice.mul(tickets);
}

/**
 * Serializes a Prisma Booking model into a JSON-safe DTO.
 */
export function toBookingDto(booking: Booking): BookingDto {
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice.toFixed(2)),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    ...(booking.cancelledAt ? { cancelledAt: booking.cancelledAt.toISOString() } : {}),
  };
}

export function toMyBookingDto(
  booking: Booking & {
    event: { name: string; venue: string; dateTime: Date; code: string; category: string };
  },
): MyBookingDto {
  return {
    ...toBookingDto(booking),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    canCancel: booking.status === BookingStatus.CONFIRMED && booking.event.dateTime > new Date(),
    event: { ...booking.event, dateTime: booking.event.dateTime.toISOString() },
  };
}
