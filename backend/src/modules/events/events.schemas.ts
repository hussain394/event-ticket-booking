import { EventCategory } from '@prisma/client';
import { z } from 'zod';

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export const createEventSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Event code is required')
    .max(32, 'Event code is too long')
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1, 'Event name is required').max(200, 'Event name is too long'),
  venue: z.string().trim().min(1, 'Venue is required').max(200, 'Venue is too long'),
  category: z.nativeEnum(EventCategory),
  dateTime: z.coerce
    .date({ message: 'Invalid event dateTime' })
    .refine((date) => date.getTime() > Date.now(), {
      message: 'Event dateTime must be in the future',
    }),
  price: z.number().nonnegative('Price cannot be negative').finite(),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .nonnegative('Seats available cannot be negative'),
});

export const searchEventsQuerySchema = z
  .object({
    name: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    venue: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    category: z.preprocess(
      (value) =>
        typeof value === 'string' && value.trim() !== '' ? value.trim().toUpperCase() : undefined,
      z.nativeEnum(EventCategory).optional(),
    ),
    dateFrom: z.preprocess(
      emptyToUndefined,
      z.coerce.date({ message: 'Invalid dateFrom' }).optional(),
    ),
    dateTo: z.preprocess(emptyToUndefined, z.coerce.date({ message: 'Invalid dateTo' }).optional()),
    minPrice: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().finite().optional()),
    maxPrice: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().finite().optional()),
  })
  .refine(
    (data) =>
      data.minPrice === undefined || data.maxPrice === undefined || data.minPrice <= data.maxPrice,
    { message: 'minPrice cannot exceed maxPrice', path: ['minPrice'] },
  )
  .refine(
    (data) =>
      data.dateFrom === undefined ||
      data.dateTo === undefined ||
      data.dateFrom.getTime() <= data.dateTo.getTime(),
    { message: 'dateFrom cannot be after dateTo', path: ['dateFrom'] },
  );

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID'),
});

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'At least one seat must be added'),
});

export const updateEventSchema = createEventSchema.partial();

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
