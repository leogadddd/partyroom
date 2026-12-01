"use client";

import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef } from "react";

let client: SupabaseClient | null = null;
function browserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  // The anon key can't read any table (RLS); it's only used for the room's broadcast channel.
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** A quick emoji reaction, sent phone-to-phone over the room's socket (never stored). */
export type Reaction = { pid: string; e: string };

/**
 * Live room connection over Supabase Realtime (a WebSocket).
 *
 * - Server pings ("changed", "drawn", ...) carry no data; `onChange` refetches
 *   through the token-checked API. Also fires on tab focus and every 30s.
 * - "react" messages go straight between devices for speed and reach `onReact`.
 *
 * Returns `send` for reactions; it's a no-op until the socket is connected.
 */
export function useRoomLive(roomId: string | undefined, onChange: () => void, onReact?: (r: Reaction) => void) {
  const cb = useRef(onChange);
  const reactCb = useRef(onReact);
  const chRef = useRef<RealtimeChannel | null>(null);
  useEffect(() => {
    cb.current = onChange;
    reactCb.current = onReact;
  });

  useEffect(() => {
    if (!roomId) return;
    const fire = () => cb.current();
    const sb = browserClient();
    const ch = sb
      ?.channel(`room:${roomId}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "*" }, (msg) => {
        if (msg.event === "react") reactCb.current?.(msg.payload as Reaction);
        else fire();
      })
      .subscribe();
    chRef.current = ch ?? null;
    const onVis = () => document.visibilityState === "visible" && fire();
    document.addEventListener("visibilitychange", onVis);
    const poll = setInterval(fire, 30_000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(poll);
      chRef.current = null;
      if (sb && ch) sb.removeChannel(ch);
    };
  }, [roomId]);

  return useCallback((r: Reaction) => {
    chRef.current?.send({ type: "broadcast", event: "react", payload: r });
  }, []);
}
