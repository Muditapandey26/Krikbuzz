import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authenticateUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ask } from '../services/ask.js';

const schema = z.object({ question: z.string().trim().min(3, 'Ask a question').max(200) });
const limiter = rateLimit({ windowMs: 60_000, limit: 10, keyGenerator: (req) => req.user.id });

export const askRouter = Router();
askRouter.post('/:id/ask', authenticateUser, limiter, validate(schema),
  async (req, res) => res.json(await ask(req.params.id, req.body.question)));