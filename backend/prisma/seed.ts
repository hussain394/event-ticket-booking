import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { EventCategory, PrismaClient, Role } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && (!process.env.ADMIN_EMAIL?.trim() || !process.env.ADMIN_PASSWORD)) {
    throw new Error('Production seeding requires ADMIN_EMAIL and ADMIN_PASSWORD.');
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@tickets.dev').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: 'Admin User',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
    create: {
      name: 'Admin User',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  if (!isProduction) {
    const demoUserHash = await bcrypt.hash('User@123', 10);
    await prisma.user.upsert({
      where: { email: 'user@tickets.dev' },
      update: {
        name: 'Demo User',
        passwordHash: demoUserHash,
        role: Role.USER,
      },
      create: {
        name: 'Demo User',
        email: 'user@tickets.dev',
        passwordHash: demoUserHash,
        role: Role.USER,
      },
    });
  }

  const sampleEvents = [
    {
      code: 'CONC-101',
      name: 'Midnight Indie Rock Live',
      venue: 'Phoenix Arena, Mumbai',
      category: EventCategory.CONCERT,
      dateTime: daysFromNow(5, 20),
      price: '1499.00',
      seatsAvailable: 120,
    },
    {
      code: 'CONC-102',
      name: 'Symphony Under the Stars',
      venue: 'Jawaharlal Nehru Stadium, Delhi',
      category: EventCategory.CONCERT,
      dateTime: daysFromNow(14, 19),
      price: '2499.50',
      seatsAvailable: 0, // Sold out future event
    },
    {
      code: 'CONF-201',
      name: 'TypeScript & Cloud Summit 2027',
      venue: 'BIEC Convention Hall, Bengaluru',
      category: EventCategory.CONFERENCE,
      dateTime: daysFromNow(10, 9),
      price: '3999.00',
      seatsAvailable: 85,
    },
    {
      code: 'CONF-202',
      name: 'AI Systems Engineering Forum',
      venue: 'HICC Novotel, Hyderabad',
      category: EventCategory.CONFERENCE,
      dateTime: daysFromNow(22, 10),
      price: '4500.00',
      seatsAvailable: 60,
    },
    {
      code: 'SPRT-301',
      name: 'Premier T20 Night Clash',
      venue: 'Wankhede Stadium, Mumbai',
      category: EventCategory.SPORTS,
      dateTime: daysFromNow(7, 19),
      price: '1999.00',
      seatsAvailable: 250,
    },
    {
      code: 'SPRT-302',
      name: 'National Badminton Finals',
      venue: 'Kanteerava Indoor Stadium, Bengaluru',
      category: EventCategory.SPORTS,
      dateTime: daysFromNow(18, 17),
      price: '899.00',
      seatsAvailable: 45,
    },
    {
      code: 'THTR-401',
      name: 'The Glass Menagerie',
      venue: 'Prithvi Theatre, Mumbai',
      category: EventCategory.THEATRE,
      dateTime: daysFromNow(4, 18),
      price: '650.00',
      seatsAvailable: 30,
    },
    {
      code: 'THTR-402',
      name: 'Shakespeare in Monsoon',
      venue: 'Kamani Auditorium, Delhi',
      category: EventCategory.THEATRE,
      dateTime: daysFromNow(28, 19),
      price: '1150.00',
      seatsAvailable: 75,
    },
    {
      code: 'CONC-103',
      name: 'Acoustic Folk Evening',
      venue: 'Gylph Amphitheatre, Pune',
      category: EventCategory.CONCERT,
      dateTime: daysFromNow(35, 18),
      price: '799.00',
      seatsAvailable: 90,
    },
  ];

  if (isProduction) {
    await prisma.event.createMany({ data: sampleEvents, skipDuplicates: true });
  } else {
    for (const event of sampleEvents) {
      await prisma.event.upsert({
        where: { code: event.code },
        update: {
          name: event.name,
          venue: event.venue,
          category: event.category,
          dateTime: event.dateTime,
          price: event.price,
          seatsAvailable: event.seatsAvailable,
        },
        create: event,
      });
    }
  }

  console.log(`Seed completed: admin user and ${sampleEvents.length} sample events.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
