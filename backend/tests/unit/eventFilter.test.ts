import { EventCategory, Prisma } from '@prisma/client';
import { buildEventFilter } from '../../src/modules/events/events.filter';

describe('buildEventFilter', () => {
  const now = new Date('2026-12-12T10:00:00.000Z');

  it('always filters for upcoming events when no query params are supplied', () => {
    const where = buildEventFilter({}, now);
    expect(where).toEqual({
      dateTime: { gt: now },
    });
  });

  it('ignores dateFrom when it is in the past relative to now', () => {
    const pastFrom = new Date('2026-12-10T00:00:00.000Z');
    const dateTo = new Date('2026-12-20T00:00:00.000Z');
    const where = buildEventFilter({ dateFrom: pastFrom, dateTo }, now);

    expect(where.dateTime).toEqual({
      gt: now,
      lte: dateTo,
    });
  });

  it('builds case-insensitive text, exact category, date, and Decimal price filters', () => {
    const dateFrom = new Date('2026-12-15T00:00:00.000Z');
    const where = buildEventFilter(
      {
        name: 'rock',
        venue: 'mumbai',
        category: EventCategory.CONCERT,
        dateFrom,
        minPrice: 500,
        maxPrice: 1500.5,
      },
      now,
    );

    expect(where).toEqual({
      dateTime: { gt: now, gte: dateFrom },
      name: { contains: 'rock', mode: 'insensitive' },
      venue: { contains: 'mumbai', mode: 'insensitive' },
      category: EventCategory.CONCERT,
      price: {
        gte: new Prisma.Decimal('500.00'),
        lte: new Prisma.Decimal('1500.50'),
      },
    });
  });
});
