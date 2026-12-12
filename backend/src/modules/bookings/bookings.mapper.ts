import { Booking, BookingStatus, Prisma } from '@prisma/client';

export interface BookingDto {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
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
  };
}
