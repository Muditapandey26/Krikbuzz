import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import * as auth from '../controllers/auth.js';
import { authenticateUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const email = z.email('Enter a valid email');
const signupSchema = z.object({
  email,
  password: z.string().min(8, 'Password needs 8 characters').max(72),
  name: z.string().trim().min(2, 'Enter your name').max(40),
});
const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });

const limiter = rateLimit({ windowMs: 60_000, limit: 20 });

export const authRouter = Router();
authRouter.post('/signup', limiter, validate(signupSchema), auth.signup);
authRouter.post('/login', limiter, validate(loginSchema), auth.login);
authRouter.get('/me', authenticateUser, auth.me);