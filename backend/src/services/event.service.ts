import { Event, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import {
  CreateEventInput,
  ListEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EventResponse = Omit<Event, 'ticketPrice'> & {
  ticketPrice: number;
};

function formatEvent(event: Event): EventResponse {
  return {
    ...event,
    ticketPrice: Number(event.ticketPrice),
  };
}

function assertValidUuid(id: string): void {
  if (!UUID_REGEX.test(id)) {
    throw new AppError(404, 'Event not found');
  }
}

/**
 * Creates a new event owned by the given organizer, initializing availableSeats to totalSeats.
 */
export async function createEvent(
  organizerId: string,
  input: CreateEventInput
): Promise<EventResponse> {
  const existing = await prisma.event.findUnique({
    where: { eventCode: input.eventCode },
  });

  if (existing) {
    throw new AppError(409, 'Event code already exists');
  }

  const event = await prisma.event.create({
    data: {
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: input.ticketPrice,
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
      organizerId,
    },
  });

  return formatEvent(event);
}

/**
 * Lists events ordered by dateTime with optional search, venue, and category filters.
 */
export async function listEvents(filters: ListEventsQuery): Promise<EventResponse[]> {
  const where: Prisma.EventWhereInput = {};

  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: 'insensitive' } },
      { venue: { contains: filters.search, mode: 'insensitive' } },
      { category: { contains: filters.search, mode: 'insensitive' } },
      { eventCode: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  if (filters.venue) {
    where.venue = { contains: filters.venue, mode: 'insensitive' };
  }

  if (filters.category) {
    where.category = { contains: filters.category, mode: 'insensitive' };
  }

  const events = await prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });

  return events.map(formatEvent);
}

/**
 * Fetches a single event by ID or throws 404 if not found.
 */
export async function getEventById(id: string): Promise<EventResponse> {
  assertValidUuid(id);

  const event = await prisma.event.findUnique({
    where: { id },
  });

  if (!event) {
    throw new AppError(404, 'Event not found');
  }

  return formatEvent(event);
}

/**
 * Updates an event after verifying it exists and belongs to the requesting organizer.
 */
export async function updateEvent(
  id: string,
  organizerId: string,
  input: UpdateEventInput
): Promise<EventResponse> {
  assertValidUuid(id);

  const existing = await prisma.event.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError(404, 'Event not found');
  }

  if (existing.organizerId !== organizerId) {
    throw new AppError(403, 'Forbidden');
  }

  const data: Prisma.EventUpdateInput = {
    ...(input.eventCode !== undefined && { eventCode: input.eventCode }),
    ...(input.name !== undefined && { name: input.name }),
    ...(input.venue !== undefined && { venue: input.venue }),
    ...(input.category !== undefined && { category: input.category }),
    ...(input.dateTime !== undefined && { dateTime: input.dateTime }),
    ...(input.ticketPrice !== undefined && { ticketPrice: input.ticketPrice }),
  };

  if (input.totalSeats !== undefined) {
    const bookedSeats = existing.totalSeats - existing.availableSeats;
    if (input.totalSeats < bookedSeats) {
      throw new AppError(400, 'Total seats cannot be less than already booked seats');
    }
    data.totalSeats = input.totalSeats;
    data.availableSeats = input.totalSeats - bookedSeats;
  }

  const updated = await prisma.event.update({
    where: { id },
    data,
  });

  return formatEvent(updated);
}

/**
 * Deletes an event after verifying it exists and belongs to the requesting organizer.
 */
export async function deleteEvent(id: string, organizerId: string): Promise<void> {
  assertValidUuid(id);

  const existing = await prisma.event.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError(404, 'Event not found');
  }

  if (existing.organizerId !== organizerId) {
    throw new AppError(403, 'Forbidden');
  }

  await prisma.event.delete({
    where: { id },
  });
}
