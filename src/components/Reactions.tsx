"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatars";
import type { Reaction } from "@/lib/client/live";
import { play } from "@/lib/client/sound";

export const REACTIONS = ["🎉", "😂", "😍", "🔥", "👏", "🎁", "🎄", "😱"] as const;
const isReaction = (e: unknown): e is string => typeof e === "string" && (REACTIONS as readonly string[]).includes(e);

type Who = { id: string; name: string; avatar: string };
type Float = { key: number; e: string; who?: Who; x: number; drift: number };

const MAX_ON_SCREEN = 40;
let seq = 0;

/**
 * Floating reactions. `receive` takes raw messages off the socket and drops
 * anything that isn't a known emoji from someone in the room (any device on
 * the channel could send junk). `show` is for your own taps.
 */
export function useReactionFloats(players: Who[]) {
  const [floats, setFloats] = useState<Float[]>([]);
  const lastSound = useRef(0);
  const byId = useRef(new Map<string, Who>());
  useEffect(() => {
    byId.current = new Map(players.map((p) => [p.id, p]));
  }, [players]);

  const add = useCallback((e: string, who?: Who) => {
    const f: Float = { key: ++seq, e, who, x: 8 + Math.random() * 84, drift: (Math.random() - 0.5) * 60 };
    setFloats((all) => [...all.slice(-(MAX_ON_SCREEN - 1)), f]);
    setTimeout(() => setFloats((all) => all.filter((x) => x.key !== f.key)), 3200);
    const now = Date.now();
    if (now - lastSound.current > 120) {
      lastSound.current = now;
      play("pop");
    }
  }, []);

  const receive = useCallback(
    (r: Reaction) => {
      const who = r && typeof r.pid === "string" ? byId.current.get(r.pid) : undefined;
      if (!who || !isReaction(r.e)) return;
      add(r.e, who);
    },
    [add],
  );

  return { floats, receive, show: add };
}

/** `range` keeps floats inside a horizontal band (in %), e.g. clear of the TV's QR code so it stays scannable. */
export function ReactionFloats({ floats, big = false, range = [0, 100] }: { floats: Float[]; big?: boolean; range?: [number, number] }) {
  const [lo, hi] = range;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      <AnimatePresence>
        {floats.map((f) => (
          <motion.div
            key={f.key}
            className="absolute bottom-0 flex flex-col items-center"
            style={{ left: `${lo + (f.x / 100) * (hi - lo)}%` }}
            initial={{ y: 40, x: "-50%", opacity: 0, scale: 0.4 }}
            animate={{ y: big ? "-82vh" : "-60vh", x: ["-50%", `calc(-50% + ${f.drift}px)`, `calc(-50% + ${-f.drift / 2}px)`], opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1, 0.9] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3, ease: "easeOut", times: [0, 0.15, 0.75, 1] }}
          >
            <span className={big ? "text-7xl" : "text-4xl"}>{f.e}</span>
            {f.who && big && (
              <span className="mt-1 flex items-center gap-1.5 rounded-full border-2 border-edge bg-white py-0.5 pr-3 pl-0.5 shadow-pop-sm">
                <Avatar id={f.who.avatar} size={32} alive={false} />
                <span className="font-display text-lg font-semibold">{f.who.name}</span>
              </span>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Tap an emoji to send it to the room. Lightly rate limited so nobody floods the TV. */
export function ReactionBar({ onReact, className = "" }: { onReact: (e: string) => void; className?: string }) {
  const last = useRef(0);
  return (
    <div className={`flex items-center justify-between gap-1 ${className}`} role="group" aria-label="Reactions">
      {REACTIONS.map((e) => (
        <motion.button
          key={e}
          type="button"
          whileTap={{ scale: 1.5, rotate: -12 }}
          transition={{ type: "spring", stiffness: 600, damping: 12 }}
          onClick={() => {
            const now = Date.now();
            if (now - last.current < 300) return;
            last.current = now;
            onReact(e);
          }}
          className="flex size-10 items-center justify-center rounded-xl text-2xl hover:bg-cream-deep sm:size-11"
          aria-label={`React ${e}`}
        >
          {e}
        </motion.button>
      ))}
    </div>
  );
}
