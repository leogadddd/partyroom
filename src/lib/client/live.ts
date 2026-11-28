"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useRef } from "react";

let client: SupabaseClient | null = null;
function browserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  // The anon key can't read any table (RLS); it's only used to hear "something changed" pings.
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/**
 * Calls `onChange` whenever the server pings this room, when the tab regains
 * focus, and every 30s as a fallback. The ping carries no data; the caller
 * refetches through the token-checked API.
 */
export function useRoomLive(roomId: string | undefined, onChange: () => void) {
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });

  useEffect(() => {
    if (!roomId) return;
    const fire = () => cb.current();
    const sb = browserClient();
    const ch = sb?.channel(`room:${roomId}`).on("broadcast", { event: "*" }, fire).subscribe();
    const onVis = () => document.visibilityState === "visible" && fire();
    document.addEventListener("visibilitychange", onVis);
    const poll = setInterval(fire, 30_000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(poll);
      if (sb && ch) sb.removeChannel(ch);
    };
  }, [roomId]);
}
