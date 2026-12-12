import { Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../utils/AppError';
import { EventDto, toEventDto } from './events.mapper';
import { CreateEventInput, SearchEventsQuery } from './events.schemas';

/**
 * Creates a new event with an uppercased unique code. Rejects duplicate codes with 409 EVENT_CODE_EXISTS.
 */
export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  try {
    const event = await prisma.event.create({
      data: {
        code: input.code,
        name: input.name,
        venue: input.venue,
        category: input.category,
        dateTime: input.dateTime,
        price: new Prisma.Decimal(input.price.toFixed(2)),
        seatsAvailable: input.seatsAvailable,
      },
    });
    return toEventDto(event);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this code already exists.');
    }
    throw err;
  }
}

/**
 * Returns all upcoming events (`dateTime > now`), sorted ascending by date/time.
 */
export async function listUpcomingEvents(): Promise<EventDto[]> {
  const events = await prisma.event.findMany({
    where: {
      dateTime: { gt: new Date() },
    },
    orderBy: {
      dateTime: 'asc',
    },
  });

  return events.map(toEventDto);
}

/**
 * Searches upcoming events matching all provided filters (combined with AND),
 * excluding past events, sorted ascending by date/time.
 */
export async function searchEvents(query: SearchEventsQuery): Promise<EventDto[]> {
  const now = new Date();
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

  const where: Prisma.EventWhereInput = {
    dateTime: dateFilter,
    ...(query.name ? { name: { contains: query.name, mode: 'insensitive' } } : {}),
    ...(query.venue ? { venue: { contains: query.venue, mode: 'insensitive' } } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.minPrice !== undefined || query.maxPrice !== undefined ? { price: priceFilter } : {}),
  };

  const events = await prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });

  return events.map(toEventDto);
}
