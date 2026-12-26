import { db, authClient } from '../config/supabase.js';
import { HttpError } from '../utils/errors.js';

export async function login({ email, password }) {
  const { data, error } = await authClient().auth.signInWithPassword({ email, password });
  if (error) throw new HttpError(401, 'Wrong email or password');

  const profile = await db()
    .from('profiles').select('id, name, role').eq('id', data.user.id).single();
  if (profile.error) throw profile.error;

  return { token: data.session.access_token, user: profile.data };
}

export async function signup({ email, password, name }) {
  const { error } = await db().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error?.code === 'email_exists') throw new HttpError(409, 'Email already registered');
  if (error) throw new HttpError(400, error.message);

  return login({ email, password });
}