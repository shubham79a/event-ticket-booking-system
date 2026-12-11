import { Router } from 'express';
import * as eventController from '../controllers/event.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

export const eventRouter = Router();

eventRouter.get('/', eventController.list);
eventRouter.get('/:id', eventController.getById);
eventRouter.post('/', authenticate, authorize('ORGANIZER'), eventController.create);
eventRouter.patch('/:id', authenticate, authorize('ORGANIZER'), eventController.update);
eventRouter.delete('/:id', authenticate, authorize('ORGANIZER'), eventController.remove);
