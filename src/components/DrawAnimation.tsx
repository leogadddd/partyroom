"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { Confetti, Doodle, Sticker } from "@/components/ui";
import type { Player } from "@/lib/mock";

/** Names fly into a top hat, the hat wiggles, confetti. Never shows matches. */
export function DrawAnimation({ players, onDone }: { players: Player[]; onDone: () => void }) {
  const [phase, setPhase] = useState<"fly" | "shake" | "done">("fly");
  const flyTime = 0.35 * players.length + 0.6;

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("shake"), flyTime * 1000);
    const t2 = setTimeout(() => setPhase("done"), flyTime * 1000 + 1300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [flyTime]);

  return (
    <motion.div className="paper fixed inset-0 z-[65] flex flex-col items-center justify-center overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Confetti active={phase === "done"} count={90} />

      <div className="relative h-[60vh] w-full max-w-lg">
        {players.map((p, i) => {
          const angle = (i / players.length) * Math.PI - Math.PI;
          const sx = Math.cos(angle) * 160;
          const sy = Math.sin(angle) * 180 - 40;
          return (
            <motion.div
              key={p.id}
              className="absolute left-1/2 top-[62%] flex -translate-x-1/2 flex-col items-center"
              initial={{ x: sx, y: sy, opacity: 0, scale: 1 }}
              animate={{ x: [sx, sx, 0], y: [sy, sy, 10], opacity: [0, 1, 0], scale: [1, 1, 0.3] }}
              transition={{ duration: 1.1, delay: i * 0.35, times: [0, 0.35, 1], ease: "easeIn" }}
            >
              <Avatar id={p.avatar} size={56} />
              <span className="mt-1 rounded-md border-2 border-ink bg-white px-1.5 text-xs font-bold">{p.name}</span>
            </motion.div>
          );
        })}

        {/* top hat */}
        <motion.svg
          viewBox="0 0 200 170"
          className="absolute bottom-0 left-1/2 w-56 -translate-x-1/2"
          animate={phase === "shake" ? { rotate: [0, -8, 8, -6, 6, 0], y: [0, -6, 0, -4, 0] } : phase === "done" ? { y: [0, -16, 0] } : {}}
          transition={{ duration: phase === "shake" ? 1.1 : 0.5 }}
          aria-hidden
        >
          <ellipse cx="100" cy="40" rx="78" ry="20" fill="#231b16" />
          <path d="M40 40 L48 150 Q100 166 152 150 L160 40 Z" fill="#3b3333" stroke="#231b16" strokeWidth="5" strokeLinejoin="round" />
          <path d="M44 105 Q100 120 156 105 L154 128 Q100 142 46 128 Z" fill="#f0475b" stroke="#231b16" strokeWidth="5" strokeLinejoin="round" />
          <ellipse cx="100" cy="40" rx="60" ry="12" fill="#14100e" />
          <path d="M60 60 Q66 90 62 130" stroke="#fff" strokeOpacity=".15" strokeWidth="8" strokeLinecap="round" fill="none" />
        </motion.svg>
        <Doodle kind="burst" color="#ffd43b" className="absolute bottom-36 left-[18%] size-12" />
        <Doodle kind="sparkle" color="#4169f0" className="absolute right-[20%] bottom-40 size-9" />
      </div>

      <div className="mt-6 h-36 text-center">
        {phase !== "done" ? (
          <p className="font-display text-3xl font-semibold">{phase === "fly" ? "Into the hat…" : "Shuffling…"}</p>
        ) : (
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
            <h2 className="font-display text-5xl font-bold">Names are drawn!</h2>
            <div className="mt-2">
              <Sticker tilt={-4} color="bg-lilac">
                shhh! even you don&apos;t know
              </Sticker>
            </div>
            <button className="btn btn-primary mt-5" onClick={onDone}>
              Back to dashboard
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
