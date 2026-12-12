import { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import * as bookingService from '../services/booking.service';
import { getAuthenticatedUserId, getRouteParam } from '../utils/request';
import { createBookingSchema } from '../validators/booking.validator';

/**
 * Handles POST /api/bookings.
 */
export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const input = createBookingSchema.parse(req.body);
  const booking = await bookingService.createBooking(getAuthenticatedUserId(req), input);
  res.status(201).json({ booking });
});

/**
 * Handles GET /api/bookings/my.
 */
export const listMy = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const bookings = await bookingService.listMyBookings(getAuthenticatedUserId(req));
  res.status(200).json({ bookings });
});

/**
 * Handles PATCH /api/bookings/:id/cancel.
 */
export const cancel = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const booking = await bookingService.cancelBooking(
    getRouteParam(req, 'id', 'Invalid booking ID'),
    getAuthenticatedUserId(req)
  );
  res.status(200).json({ booking });
});
