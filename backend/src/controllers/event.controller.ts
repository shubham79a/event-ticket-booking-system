import { Request, Response } from 'express';
import { AppError, asyncHandler } from '../middlewares/error.middleware';
import * as eventService from '../services/event.service';
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

/**
 * Handles POST /api/events.
 */
export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, 'Unauthorized');
  }

  const input = createEventSchema.parse(req.body);
  const event = await eventService.createEvent(req.user.userId, input);
  res.status(201).json({ event });
});

/**
 * Handles GET /api/events.
 */
export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const query = listEventsQuerySchema.parse(req.query);
  const events = await eventService.listEvents(query);
  res.status(200).json({ events });
});

function getEventIdParam(req: Request): string {
  const { id } = req.params;
  if (typeof id !== 'string') {
    throw new AppError(400, 'Invalid event ID');
  }
  return id;
}

/**
 * Handles GET /api/events/:id.
 */
export const getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const event = await eventService.getEventById(getEventIdParam(req));
  res.status(200).json({ event });
});

/**
 * Handles PATCH /api/events/:id.
 */
export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, 'Unauthorized');
  }

  const input = updateEventSchema.parse(req.body);
  const event = await eventService.updateEvent(getEventIdParam(req), req.user.userId, input);
  res.status(200).json({ event });
});

/**
 * Handles DELETE /api/events/:id.
 */
export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, 'Unauthorized');
  }

  await eventService.deleteEvent(getEventIdParam(req), req.user.userId);
  res.status(204).send();
});
