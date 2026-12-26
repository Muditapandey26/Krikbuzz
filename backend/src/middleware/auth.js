import { db } from '../config/supabase.js';
import { HttpError } from '../utils/errors.js';

export async function authenticateUser(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) throw new HttpError(401, 'Login required');

  const { data, error } = await db().auth.getUser(token);
  if (error) throw new HttpError(401, 'Invalid or expired token');

  // The role comes from our database, never from the request
  const profile = await db()
    .from('profiles').select('id, name, role').eq('id', data.user.id).single();
  if (profile.error) throw profile.error;

  req.user = profile.data;
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Admin only');
  next();
}