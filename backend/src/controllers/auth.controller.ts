import { Request, Response } from 'express';
import { AppError, asyncHandler } from '../middlewares/error.middleware';
import * as authService from '../services/auth.service';
import { loginSchema, registerSchema } from '../validators/auth.validator';

/**
 * Handles POST /api/auth/register.
 */
export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const input = registerSchema.parse(req.body);
  const result = await authService.registerUser(input);
  res.status(201).json(result);
});

/**
 * Handles POST /api/auth/login.
 */
export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const input = loginSchema.parse(req.body);
  const result = await authService.loginUser(input);
  res.status(200).json(result);
});

/**
 * Handles GET /api/auth/me.
 */
export const me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, 'Unauthorized');
  }
  const user = await authService.getUserById(req.user.userId);
  res.status(200).json({ user });
});
