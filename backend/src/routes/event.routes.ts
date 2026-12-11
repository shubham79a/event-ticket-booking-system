import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';

export const eventRouter = Router();

eventRouter.post('/', authenticate, authorize('ORGANIZER'), (_req, res) => {
  res.status(201).json({ message: 'Event created' });
});
