import 'dotenv/config';
import { BookingStatus, Prisma, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 10;
const DEMO_BOOKING_ID = '00000000-0000-4000-8000-000000000101';

function futureDate(daysFromNow: number, utcHour: number): Date {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setUTCHours(utcHour, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  const [organizerPasswordHash, attendeePasswordHash] = await Promise.all([
    bcrypt.hash('Organizer@123', BCRYPT_ROUNDS),
    bcrypt.hash('Attendee@123', BCRYPT_ROUNDS),
  ]);

  const organizer = await prisma.user.upsert({
    where: { email: 'organizer@stagepass.dev' },
    update: {
      name: 'Alex Rivera',
      passwordHash: organizerPasswordHash,
      role: Role.ORGANIZER,
    },
    create: {
      name: 'Alex Rivera',
      email: 'organizer@stagepass.dev',
      passwordHash: organizerPasswordHash,
      role: Role.ORGANIZER,
    },
  });

  const attendee = await prisma.user.upsert({
    where: { email: 'attendee@stagepass.dev' },
    update: {
      name: 'Jordan Patel',
      passwordHash: attendeePasswordHash,
      role: Role.ATTENDEE,
    },
    create: {
      name: 'Jordan Patel',
      email: 'attendee@stagepass.dev',
      passwordHash: attendeePasswordHash,
      role: Role.ATTENDEE,
    },
  });

  const seededEventsData = [
    {
      eventCode: 'EVT-CONF-2027',
      name: 'Frontend & Design Systems Summit',
      venue: 'Jio World Convention Centre, Mumbai',
      category: 'Conference',
      dateTime: futureDate(14, 17),
      ticketPrice: new Prisma.Decimal('2499.00'),
      totalSeats: 120,
      availableSeats: 48,
    },
    {
      eventCode: 'EVT-MUSIC-102',
      name: 'Midnight Synth & Strings Live',
      venue: 'NCPA Tata Theatre, Mumbai',
      category: 'Music',
      dateTime: futureDate(21, 20),
      ticketPrice: new Prisma.Decimal('1299.00'),
      totalSeats: 50,
      availableSeats: 2,
    },
    {
      eventCode: 'EVT-WORK-305',
      name: 'Full-Stack TypeScript Workshop',
      venue: '91springboard, Bengaluru',
      category: 'Workshop',
      dateTime: futureDate(28, 15),
      ticketPrice: new Prisma.Decimal('1499.00'),
      totalSeats: 35,
      availableSeats: 19,
    },
    {
      eventCode: 'EVT-ART-410',
      name: 'Contemporary Light & Sound Exhibition',
      venue: 'India Habitat Centre, New Delhi',
      category: 'Arts',
      dateTime: futureDate(36, 18),
      ticketPrice: new Prisma.Decimal('499.00'),
      totalSeats: 150,
      availableSeats: 112,
    },
    {
      eventCode: 'EVT-COM-512',
      name: 'Open Source Builders Meetup',
      venue: 'T-Hub 2.0, Hyderabad',
      category: 'Community',
      dateTime: futureDate(45, 18),
      ticketPrice: new Prisma.Decimal('0.00'),
      totalSeats: 60,
      availableSeats: 34,
    },
    {
      eventCode: 'EVT-TECH-608',
      name: 'Distributed Systems & Cloud Night',
      venue: 'Conrad Ballroom, Pune',
      category: 'Technology',
      dateTime: futureDate(54, 19),
      ticketPrice: new Prisma.Decimal('1999.00'),
      totalSeats: 100,
      availableSeats: 98,
    },
  ];

  const eventsByCode = new Map<string, Awaited<ReturnType<typeof prisma.event.upsert>>>();

  for (const eventData of seededEventsData) {
    const event = await prisma.event.upsert({
      where: { eventCode: eventData.eventCode },
      update: {
        name: eventData.name,
        venue: eventData.venue,
        category: eventData.category,
        dateTime: eventData.dateTime,
        ticketPrice: eventData.ticketPrice,
        totalSeats: eventData.totalSeats,
        availableSeats: eventData.availableSeats,
        organizerId: organizer.id,
      },
      create: {
        ...eventData,
        organizerId: organizer.id,
      },
    });
    eventsByCode.set(event.eventCode, event);
  }

  const bookedEvent = eventsByCode.get('EVT-TECH-608');
  if (!bookedEvent) {
    throw new Error('Expected seeded event EVT-TECH-608 to exist');
  }

  const sampleTickets = 2;
  const sampleTotalPrice = new Prisma.Decimal(bookedEvent.ticketPrice).mul(sampleTickets);

  const sampleBooking = await prisma.booking.upsert({
    where: { id: DEMO_BOOKING_ID },
    update: {
      userId: attendee.id,
      eventId: bookedEvent.id,
      tickets: sampleTickets,
      totalPrice: sampleTotalPrice,
      status: BookingStatus.CONFIRMED,
    },
    create: {
      id: DEMO_BOOKING_ID,
      userId: attendee.id,
      eventId: bookedEvent.id,
      tickets: sampleTickets,
      totalPrice: sampleTotalPrice,
      status: BookingStatus.CONFIRMED,
    },
  });

  console.log(
    `Seeded users (${organizer.email}, ${attendee.email}), ${eventsByCode.size} events, and 1 booking (${sampleBooking.id}).`
  );
}

main()
  .catch((error) => {
    console.error('Failed to seed database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
