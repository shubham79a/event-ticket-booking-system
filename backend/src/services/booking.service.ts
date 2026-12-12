import { Booking, Event, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import { isValidUuid } from '../utils/validation';
import { CreateBookingInput } from '../validators/booking.validator';
import { EventResponse, formatEvent } from './event.service';

export type BookingResponse = Omit<Booking, 'totalPrice'> & {
  totalPrice: number;
  event?: EventResponse;
};

type BookingWithOptionalEvent = Booking & {
  event?: Event;
};

function formatBooking(booking: BookingWithOptionalEvent): BookingResponse {
  const { event, ...rest } = booking;
  return {
    ...rest,
    totalPrice: Number(booking.totalPrice),
    ...(event && { event: formatEvent(event) }),
  };
}

async function lockRowOrThrow(
  tx: Prisma.TransactionClient,
  table: 'Event' | 'Booking',
  id: string,
  notFoundMessage: string
): Promise<void> {
  if (!isValidUuid(id)) {
    throw new AppError(404, notFoundMessage);
  }

  // Table identifier is restricted to a literal union; id is UUID-validated before casting.
  const tableRef = Prisma.raw(`"${table}"`);
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM ${tableRef} WHERE "id" = ${id}::uuid FOR UPDATE
  `;

  if (rows.length === 0) {
    throw new AppError(404, notFoundMessage);
  }
}

async function lockAndFindEvent(
  tx: Prisma.TransactionClient,
  eventId: string
): Promise<Event> {
  await lockRowOrThrow(tx, 'Event', eventId, 'Event not found');

  const event = await tx.event.findUnique({ where: { id: eventId } });
  if (!event) {
    throw new AppError(404, 'Event not found');
  }

  return event;
}

async function lockAndFindOwnedBooking(
  tx: Prisma.TransactionClient,
  bookingId: string,
  userId: string
): Promise<Booking> {
  await lockRowOrThrow(tx, 'Booking', bookingId, 'Booking not found');

  const booking = await tx.booking.findUnique({ where: { id: bookingId } });
  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (booking.userId !== userId) {
    throw new AppError(403, 'Forbidden');
  }

  return booking;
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
    const event = await lockAndFindEvent(tx, input.eventId);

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
  const booking = await prisma.$transaction(async (tx) => {
    const existing = await lockAndFindOwnedBooking(tx, bookingId, userId);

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
