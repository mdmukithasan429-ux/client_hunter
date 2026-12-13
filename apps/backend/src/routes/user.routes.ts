import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { requireAuth, requireAdmin } from '../middleware/auth.middleware';

export const userRouter = Router();

// User records contain emails/PII and account controls — admin-only.
// (The Admin dashboard uses /admin/users; this legacy router stays guarded.)
userRouter.use(requireAuth, requireAdmin);

userRouter.get('/', UserController.list);
userRouter.get('/:id', UserController.getById);
userRouter.post('/', UserController.create);
userRouter.patch('/:id', UserController.update);
userRouter.delete('/:id', UserController.delete);
