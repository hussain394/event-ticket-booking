import { Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../utils/AppError';
import { buildEventFilter } from './events.filter';
import { EventDto, toEventDto } from './events.mapper';
import { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './events.schemas';

/** Converts common Prisma event constraint failures into stable API errors. */
function handlePrismaEventError(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2025') {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (err.code === 'P2002') {
      throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this code already exists.');
    }
  }
  throw err;
}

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
    return handlePrismaEventError(err);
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

/** Lists every event for administrators, including past and sold-out events. */
export async function listAllEvents(): Promise<EventDto[]> {
  const events = await prisma.event.findMany({ orderBy: { dateTime: "asc" } });
  return events.map(toEventDto);
}

/**
 * Searches upcoming events matching all provided filters (combined with AND),
 * excluding past events, sorted ascending by date/time.
 */
export async function searchEvents(query: SearchEventsQuery): Promise<EventDto[]> {
  const events = await prisma.event.findMany({
    where: buildEventFilter(query),
    orderBy: { dateTime: 'asc' },
  });

  return events.map(toEventDto);
}

/**
 * Partially updates an event by ID. Enforces unique event code and throws 404 EVENT_NOT_FOUND if absent.
 */
export async function updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
  try {
    const event = await prisma.event.update({
      where: { id },
      data: {
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.venue !== undefined ? { venue: input.venue } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
        ...(input.price !== undefined ? { price: new Prisma.Decimal(input.price.toFixed(2)) } : {}),
        ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
      },
    });
    return toEventDto(event);
  } catch (err) {
    return handlePrismaEventError(err);
  }
}

/**
 * Deletes an event by ID (cascading its bookings). Throws 404 EVENT_NOT_FOUND if absent.
 */
export async function deleteEvent(id: string): Promise<void> {
  try {
    await prisma.event.delete({ where: { id } });
  } catch (err) {
    handlePrismaEventError(err);
  }
}

/** Adds seats to an upcoming event; past events cannot be reopened. */
export async function addSeats(id: string, seats: number): Promise<EventDto> {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
  if (event.dateTime <= new Date())
    throw new AppError(
      400,
      'EVENT_ALREADY_STARTED',
      'Cannot add seats after the event has started.',
    );
  const updated = await prisma.event.update({
    where: { id },
    data: { seatsAvailable: { increment: seats } },
  });
  return toEventDto(updated);
}
