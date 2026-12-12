import { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import * as eventService from '../services/event.service';
import { getAuthenticatedUserId, getRouteParam } from '../utils/request';
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

/**
 * Handles POST /api/events.
 */
export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const input = createEventSchema.parse(req.body);
  const event = await eventService.createEvent(getAuthenticatedUserId(req), input);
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

/**
 * Handles GET /api/events/:id.
 */
export const getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const event = await eventService.getEventById(getRouteParam(req, 'id', 'Invalid event ID'));
  res.status(200).json({ event });
});

/**
 * Handles PATCH /api/events/:id.
 */
export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const input = updateEventSchema.parse(req.body);
  const event = await eventService.updateEvent(
    getRouteParam(req, 'id', 'Invalid event ID'),
    getAuthenticatedUserId(req),
    input
  );
  res.status(200).json({ event });
});

/**
 * Handles DELETE /api/events/:id.
 */
export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await eventService.deleteEvent(
    getRouteParam(req, 'id', 'Invalid event ID'),
    getAuthenticatedUserId(req)
  );
  res.status(204).send();
});
