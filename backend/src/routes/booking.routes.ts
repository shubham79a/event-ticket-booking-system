import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.post('/', bookingController.create);
bookingRouter.get('/my', bookingController.listMy);
bookingRouter.patch('/:id/cancel', bookingController.cancel);
