import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { createRateLimiter } from '../utils/rateLimit';

export const authRouter = Router();

const authAttemptLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: 'Too many authentication attempts. Please wait a minute and try again.',
});

authRouter.post('/register', authAttemptLimiter, AuthController.register);
authRouter.post('/login', authAttemptLimiter, AuthController.login);
authRouter.post('/logout', AuthController.logout);
authRouter.post('/forgot-password', authAttemptLimiter, AuthController.forgotPassword);
authRouter.post('/reset-password', authAttemptLimiter, AuthController.resetPassword);
authRouter.get('/apple', AuthController.appleSignIn);
authRouter.get('/me', requireAuth, AuthController.me);
authRouter.get('/providers', AuthController.providers);
authRouter.get('/google', AuthController.googleRedirect);
authRouter.get('/google/callback', AuthController.googleCallback);
authRouter.post('/google/exchange', authAttemptLimiter, AuthController.exchangeOAuthCode);
