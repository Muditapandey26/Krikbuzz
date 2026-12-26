import { Router } from 'express';
import { z } from 'zod';
import * as matches from '../services/match.js';
import { authenticateUser, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/errors.js';

const simulateSchema = z.preprocess((body) => body ?? {}, z.object({
  action: z.enum(['start', 'tick', 'pause', 'resume','end', 'takeover']).default('start'),
  sessionId: z.uuid().optional(),
  expectedSeq: z.number().int().min(0).optional(),
}));

export const matchRouter = Router();

matchRouter.get('/', async (req, res) => res.json(await matches.listMatches()));

matchRouter.get('/:id/balls', async (req, res) => {
  const since = Number(req.query.since ?? 0);
  if (!Number.isInteger(since) || since < 0) throw new HttpError(400, 'Invalid since');
  res.json(await matches.ballsSince(req.params.id, since));
});

matchRouter.post('/:id/simulate', authenticateUser, requireAdmin, validate(simulateSchema),
  async (req, res) => res.json(await matches.simulate(req.params.id, req.user.id, req.body)));