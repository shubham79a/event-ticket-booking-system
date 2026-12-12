import { Request, Response } from 'express';
import { AppError, asyncHandler } from '../middlewares/error.middleware';
import * as bookingService from '../services/booking.service';
import { createBookingSchema } from '../validators/booking.validator';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, 'Unauthorized');
  }
  return req.user.userId;
}

function getBookingIdParam(req: Request): string {
  const { id } = req.params;
  if (typeof id !== 'string') {
    throw new AppError(400, 'Invalid booking ID');
  }
  return id;
}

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
    getBookingIdParam(req),
    getAuthenticatedUserId(req)
  );
  res.status(200).json({ booking });
});
