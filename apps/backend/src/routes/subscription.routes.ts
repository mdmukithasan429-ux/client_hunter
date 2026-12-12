import { Router } from 'express';
import { SubscriptionController } from '../controllers/subscription.controller';
import { requireAuth } from '../middleware/auth.middleware';

export const subscriptionRouter = Router();

subscriptionRouter.post('/request', requireAuth, SubscriptionController.request);
subscriptionRouter.get('/status', requireAuth, SubscriptionController.status);
subscriptionRouter.get('/admin/list', requireAuth, SubscriptionController.adminList);
subscriptionRouter.patch('/admin/:id', requireAuth, SubscriptionController.adminApprove);
