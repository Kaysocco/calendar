import "server-only";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Server-only Supabase client using the service-role key.
// The browser NEVER touches Supabase directly — all reads happen in Server
// Components and all writes go through Server Actions / the webhook. This keeps
// the service key off the client and lets us skip per-row RLS policies.
//
// Initialization is lazy (via a Proxy) so importing this module during
// `next build` doesn't require env vars to be present — they're only needed at
// request time, when a query actually runs.
let client: SupabaseClient | null = null;

function init(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy .env.local.example to .env.local and fill them in (see SETUP.md)."
    );
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export const db = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const c = init();
    const value = c[prop as keyof SupabaseClient];
    return typeof value === "function" ? (value as Function).bind(c) : value;
  },
});
