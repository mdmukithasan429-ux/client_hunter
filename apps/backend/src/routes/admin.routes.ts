import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { UserController } from '../controllers/user.controller';
import { SubscriptionController } from '../controllers/subscription.controller';
import { requireAuth, requireAdmin } from '../middleware/auth.middleware';

export const adminRouter = Router();

// Every admin surface requires a signed-in admin (ADMIN_EMAILS allowlist or
// DB isAdmin flag; dev fallback documented in auth.middleware).
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/stats', AdminController.stats);

// User management (full CRUD, admin-only)
adminRouter.get('/users', UserController.list);
adminRouter.post('/users', UserController.create);
adminRouter.get('/users/:id', UserController.getById);
adminRouter.patch('/users/:id', UserController.update);
adminRouter.delete('/users/:id', UserController.delete);

// Subscription oversight (list all + approve/reject pending)
adminRouter.get('/subscriptions', AdminController.subscriptions);
adminRouter.patch('/subscriptions/:id', SubscriptionController.adminApprove);
