const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in .env');
}

/*
 * Official Supabase client (server-side only).
 *
 * The previous custom client dropped the insert/update request when
 * `.select()` was chained, so `insert(...).select().single()` silently
 * performed a GET instead of a write. The official SDK implements the full
 * query builder (select/insert/update/upsert/delete/single/maybeSingle,
 * count/head, or(), rpc) and the Auth admin APIs.
 *
 * Persistence is disabled because the server never holds a browser session;
 * every user request is verified explicitly with `auth.getUser(token)`.
 */
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

module.exports = supabase;
