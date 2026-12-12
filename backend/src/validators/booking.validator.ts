import { z } from 'zod';

export const createBookingSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a number' })
    .int('Tickets must be an integer')
    .positive('Tickets must be greater than 0'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
