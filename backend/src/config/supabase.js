import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

const options = { auth: { persistSession: false, autoRefreshToken: false } };
let admin;

export function db() {
  admin ??= createClient(env.supabaseUrl, env.supabaseSecretKey, options);
  return admin;
}

// A fresh client per login, so user sessions never mix
export function authClient() {
  return createClient(env.supabaseUrl, env.supabasePublishableKey, options);
}