import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../utils/AppError';
import { CreateEventInput } from './events.schemas';

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Event['category'];
  dateTime: string;
  price: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

function serializeEvent(event: Event): EventDto {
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
    return serializeEvent(event);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this code already exists.');
    }
    throw err;
  }
}
