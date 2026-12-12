import { Booking, Event, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import { CreateBookingInput } from '../validators/booking.validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type BookingEventResponse = Omit<Event, 'ticketPrice'> & {
  ticketPrice: number;
};

export type BookingResponse = Omit<Booking, 'totalPrice'> & {
  totalPrice: number;
  event?: BookingEventResponse;
};

type BookingWithOptionalEvent = Booking & {
  event?: Event;
};

function formatBooking(booking: BookingWithOptionalEvent): BookingResponse {
  const { event, ...rest } = booking;
  return {
    ...rest,
    totalPrice: Number(booking.totalPrice),
    ...(event && {
      event: {
        ...event,
        ticketPrice: Number(event.ticketPrice),
      },
    }),
  };
}

/**
 * Creates a confirmed booking inside a transaction with row-level locking on the Event row
 * so concurrent requests cannot oversell seats.
 */
export async function createBooking(
  userId: string,
  input: CreateBookingInput
): Promise<BookingResponse> {
  const booking = await prisma.$transaction(async (tx) => {
    const lockedEvents = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "Event" WHERE "id" = ${input.eventId}::uuid FOR UPDATE
    `;

    if (lockedEvents.length === 0) {
      throw new AppError(404, 'Event not found');
    }

    const event = await tx.event.findUnique({
      where: { id: input.eventId },
    });

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.dateTime.getTime() <= Date.now()) {
      throw new AppError(400, 'Cannot book tickets for a past event');
    }

    if (event.availableSeats < input.tickets) {
      throw new AppError(409, 'Not enough available seats');
    }

    await tx.event.update({
      where: { id: event.id },
      data: {
        availableSeats: {
          decrement: input.tickets,
        },
      },
    });

    const totalPrice = new Prisma.Decimal(event.ticketPrice).mul(input.tickets);

    return tx.booking.create({
      data: {
        userId,
        eventId: event.id,
        tickets: input.tickets,
        totalPrice,
        status: 'CONFIRMED',
      },
    });
  });

  return formatBooking(booking);
}

/**
 * Lists all bookings belonging to the authenticated user, including event details.
 */
export async function listMyBookings(userId: string): Promise<BookingResponse[]> {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });

  return bookings.map(formatBooking);
}

/**
 * Cancels a confirmed booking owned by the requesting user and restores event seats atomically.
 */
export async function cancelBooking(
  bookingId: string,
  userId: string
): Promise<BookingResponse> {
  if (!UUID_REGEX.test(bookingId)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await prisma.$transaction(async (tx) => {
    const lockedBookings = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "Booking" WHERE "id" = ${bookingId}::uuid FOR UPDATE
    `;

    if (lockedBookings.length === 0) {
      throw new AppError(404, 'Booking not found');
    }

    const existing = await tx.booking.findUnique({
      where: { id: bookingId },
    });

    if (!existing) {
      throw new AppError(404, 'Booking not found');
    }

    if (existing.userId !== userId) {
      throw new AppError(403, 'Forbidden');
    }

    if (existing.status === 'CANCELLED') {
      throw new AppError(409, 'Booking is already cancelled');
    }

    await tx.event.update({
      where: { id: existing.eventId },
      data: {
        availableSeats: {
          increment: existing.tickets,
        },
      },
    });

    return tx.booking.update({
      where: { id: existing.id },
      data: { status: 'CANCELLED' },
      include: { event: true },
    });
  });

  return formatBooking(booking);
}
