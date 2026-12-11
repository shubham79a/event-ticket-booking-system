import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/error.middleware';
import * as authService from '../services/auth.service';
import { loginSchema, registerSchema } from '../validators/auth.validator';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const result = await authService.registerUser(input);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const result = await authService.loginUser(input);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized');
    }
    const user = await authService.getUserById(req.user.userId);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}
