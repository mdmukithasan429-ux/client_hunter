import { Router } from 'express';
import { healthRouter } from './health.routes';
import { userRouter } from './user.routes';
import { leadRouter } from './lead.routes';
import { chatRouter } from './chat.routes';
import { authRouter } from './auth.routes';
import { subscriptionRouter } from './subscription.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/leads', leadRouter);
apiRouter.use('/chat', chatRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/subscriptions', subscriptionRouter);
