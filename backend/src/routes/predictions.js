import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/supabase.js';
import { authenticateUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/errors.js';

const schema = z.object({
  innings: z.number().int().min(1).max(2),
  over: z.number().int().min(0).max(19),
  bucket: z.enum(['0-5', '6-10', '11+']),
});
const STATUS = { not_found: 404, not_live: 409, locked: 409, already_predicted: 409 };
const optionalUser = (req, res, next) => (req.headers.authorization ? authenticateUser(req, res, next) : next());

export const predictionRouter = Router();

predictionRouter.post('/:id/predictions', authenticateUser, validate(schema), async (req, res) => {
  if (req.user.role !== 'fan') throw new HttpError(403, 'Only fans can predict');
  const { innings, over, bucket } = req.body;
  const { error } = await db().rpc('place_prediction', {
    p_match: req.params.id, p_user: req.user.id, p_innings: innings, p_over: over, p_bucket: bucket,
  });
  if (error) throw STATUS[error.message] ? new HttpError(STATUS[error.message], error.message) : error;
  res.status(201).json({ innings, over, bucket });
});

predictionRouter.get('/:id/predictions', authenticateUser, async (req, res) => {
  const { data, error } = await db().from('predictions')
    .select('innings, over_number, bucket, points')
    .eq('match_id', req.params.id).eq('user_id', req.user.id)
    .order('innings', { ascending: false }).order('over_number', { ascending: false });
  if (error) throw error;
  res.json({ predictions: data });
});

predictionRouter.get('/:id/leaderboard', optionalUser, async (req, res) => {
  const { data, error } = await db().rpc('leaderboard', { p_match: req.params.id });
  if (error) throw error;
    let rows = data;
  const match = await db().from('matches').select('id').eq('id', req.params.id).maybeSingle();
  if (match.error) throw match.error;
  if (!match.data) {
    const card = await db().from('scorecards').select('leaderboard')
      .eq('match_id', req.params.id).order('id', { ascending: false }).limit(1).maybeSingle();
    if (card.error) throw card.error;
    rows = card.data?.leaderboard ?? [];
  }
  res.json({
    leaderboard: rows.map((row, i) => ({
      rank: i + 1, name: row.name, points: row.points, correct: row.correct,
      isYou: row.user_id === req.user?.id,
    })),
  });
});