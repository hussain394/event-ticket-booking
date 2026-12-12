import { Prisma } from '@prisma/client';
import { SearchEventsQuery } from './events.schemas';

/**
 * Builds a Prisma `EventWhereInput` filter for upcoming events from validated search query params.
 * Always excludes past events (`dateTime > now`) and combines all supplied criteria with AND.
 */
export function buildEventFilter(
  query: SearchEventsQuery,
  now: Date = new Date(),
): Prisma.EventWhereInput {
  const dateFilter: Prisma.DateTimeFilter = {
    gt: now,
  };

  if (query.dateFrom !== undefined && query.dateFrom.getTime() > now.getTime()) {
    dateFilter.gte = query.dateFrom;
  }
  if (query.dateTo !== undefined) {
    dateFilter.lte = query.dateTo;
  }

  const priceFilter: Prisma.DecimalFilter = {};
  if (query.minPrice !== undefined) {
    priceFilter.gte = new Prisma.Decimal(query.minPrice.toFixed(2));
  }
  if (query.maxPrice !== undefined) {
    priceFilter.lte = new Prisma.Decimal(query.maxPrice.toFixed(2));
  }

  return {
    dateTime: dateFilter,
    ...(query.name ? { name: { contains: query.name, mode: 'insensitive' } } : {}),
    ...(query.venue ? { venue: { contains: query.venue, mode: 'insensitive' } } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.minPrice !== undefined || query.maxPrice !== undefined ? { price: priceFilter } : {}),
  };
}
