import { Event, EventCategory } from '@prisma/client';

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Serializes a Prisma Event model into a consistent JSON-safe DTO
 * (converting Decimal price to a 2-decimal number and Dates to ISO-8601 strings).
 */
export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    price: Number(event.price.toFixed(2)),
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}
