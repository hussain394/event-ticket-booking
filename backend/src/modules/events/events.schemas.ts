import { EventCategory } from '@prisma/client';
import { z } from 'zod';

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

export type CreateEventInput = z.infer<typeof createEventSchema>;
