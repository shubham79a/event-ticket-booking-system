import { Request } from 'express';
import { AppError } from '../middlewares/error.middleware';

/**
 * Extracts the authenticated user ID from req.user or throws 401.
 */
export function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, 'Unauthorized');
  }
  return req.user.userId;
}

/**
 * Extracts a single string route parameter or throws 400 when missing or malformed.
 */
export function getRouteParam(req: Request, paramName: string, errorMessage: string): string {
  const value = req.params[paramName];
  if (typeof value !== 'string') {
    throw new AppError(400, errorMessage);
  }
  return value;
}
