import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

let client: SupabaseClient | null = null;

/** Service-role client. Server only: bypasses RLS, never ship to the browser. */
export function db() {
  client ??= createClient(env.supabaseUrl, env.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Tell everyone watching a room to refetch. Carries no data, so it leaks nothing. */
export async function pingRoom(roomId: string, event = "changed") {
  const ch = db().channel(`room:${roomId}`);
  try {
    await ch.httpSend(event, { at: Date.now() });
  } catch {
    // Live updates are best effort; clients also refetch on focus.
  } finally {
    await db().removeChannel(ch);
  }
}
