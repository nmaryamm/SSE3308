import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && key && !url.includes('YOUR-PROJECT-REF'));

// The anon/publishable key is public. It only lets the browser do what RLS allows:
// read its own rows. All writes go through the Edge Functions.
export const supabase = isConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

/**
 * Calls an Edge Function. supabase-js automatically attaches the logged-in
 * student's access token (Authorization: Bearer <JWT>) to the request.
 */
export async function callFunction(name, body = {}) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data;

  let message = 'Something went wrong. Please try again.';
  const res = error.context;
  if (res && typeof res.json === 'function') {
    try {
      const payload = await res.json();
      if (payload?.error?.message) message = payload.error.message;
    } catch {
      /* not JSON */
    }
  } else if (error.name === 'FunctionsFetchError') {
    message = 'Cannot reach the server. Check your internet connection.';
  }
  throw new Error(message);
}
