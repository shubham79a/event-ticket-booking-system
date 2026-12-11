import express from 'express';
import { errorHandler } from './middlewares/error.middleware';
import { authRouter } from './routes/auth.routes';
import { eventRouter } from './routes/event.routes';
import { healthRouter } from './routes/health.routes';

const app = express();

app.use(express.json());
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use(errorHandler);

export default app;
