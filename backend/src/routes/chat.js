import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/supabase.js';
import { authenticateUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { isAllowed } from '../services/moderation.js';
import { HttpError } from '../utils/errors.js';

const schema = z.object({ text: z.string().trim().min(1, 'Type a message').max(300, 'Keep it under 300 characters') });
const STATUS = { not_found: 404, rate_limited: 429 };

async function rpc(name, args) {
  const { data, error } = await db().rpc(name, args);
  if (error) throw STATUS[error.message] ? new HttpError(STATUS[error.message], error.message) : error;
  return data;
}

export const chatRouter = Router();

chatRouter.get('/:id/chat', async (req, res) => {
  const { data, error } = await db().from('chat_messages')
    .select('messageId:id, text, createdAt:created_at, profiles(name)')
    .eq('match_id', req.params.id).order('id', { ascending: false }).limit(50);
  if (error) throw error;
  res.json({ messages: data.reverse().map(({ profiles, ...m }) => ({ ...m, name: profiles.name })) });
});

chatRouter.post('/:id/chat', authenticateUser, validate(schema), async (req, res) => {
  if (req.user.role !== 'fan') throw new HttpError(403, 'Only fans can chat');
  const args = { p_match: req.params.id, p_user: req.user.id };
  await rpc('record_chat_attempt', args); // counted before moderation
  if (!(await isAllowed(req.body.text))) throw new HttpError(422, 'rejected');
  res.status(201).json({ message: await rpc('save_chat', { ...args, p_text: req.body.text }) });
});