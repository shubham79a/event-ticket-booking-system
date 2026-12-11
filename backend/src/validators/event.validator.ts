import { z } from 'zod';

const futureDateSchema = z.coerce
  .date()
  .refine((date) => date.getTime() > Date.now(), {
    message: 'Event dateTime must be in the future',
  });

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1, 'Category is required'),
  dateTime: futureDateSchema,
  ticketPrice: z.coerce.number().min(0, 'Ticket price must be non-negative'),
  totalSeats: z.coerce.number().int().positive('Total seats must be greater than 0'),
});

export const updateEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code cannot be empty').optional(),
  name: z.string().trim().min(1, 'Event name cannot be empty').optional(),
  venue: z.string().trim().min(1, 'Venue cannot be empty').optional(),
  category: z.string().trim().min(1, 'Category cannot be empty').optional(),
  dateTime: futureDateSchema.optional(),
  ticketPrice: z.coerce.number().min(0, 'Ticket price must be non-negative').optional(),
  totalSeats: z.coerce.number().int().positive('Total seats must be greater than 0').optional(),
});

export const listEventsQuerySchema = z.object({
  search: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
