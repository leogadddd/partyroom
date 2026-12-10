"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar } from "@/components/avatars";
import { Confetti, Doodle, Sticker } from "@/components/ui";
import { play } from "@/lib/client/sound";

type Who = { id: string; name: string; avatar: string };

/**
 * Names fly into a top hat, the hat shakes, confetti. Never shows matches.
 * `confirmed` lets the real draw request finish before we celebrate; until then
 * the hat keeps shaking. `finale` replaces the default "back" ending, so each
 * screen can end the show its own way (players go on to open their gift).
 * `bare` drops the full-screen backdrop, for a parent that owns the stage.
 */
export function DrawAnimation({
  players: cast,
  onDone,
  confirmed = true,
  finale,
  bare = false,
}: {
  players: Who[];
  onDone?: () => void;
  confirmed?: boolean;
  finale?: ReactNode;
  bare?: boolean;
}) {
  const t = useTranslations("draw");
  // Freeze who's in the hat when the show starts. Screens refetch the room on
  // every live ping, and a fresh players array used to restart the timeline
  // over and over, leaving the TV stuck on "Shuffling…".
  const [players] = useState(cast);
  const [phase, setPhase] = useState<"fly" | "shake" | "done">("fly");
  // Cap the fly-in so big rooms don't take forever.
  const step = Math.min(0.35, 4 / Math.max(players.length, 1));
  const flyTime = step * players.length + 0.6;
  const [shaken, setShaken] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("shake"), flyTime * 1000);
    const t2 = setTimeout(() => setShaken(true), flyTime * 1000 + 1300);
    // A whoosh as each name drops in (capped so big rooms aren't a wall of noise).
    const every = Math.max(1, Math.ceil(players.length / 12));
    const drops = players
      .map((_, i) => i)
      .filter((i) => i % every === 0)
      .map((i) => setTimeout(() => play("whoosh"), (i * step + 0.6) * 1000));
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      drops.forEach(clearTimeout);
    };
  }, [flyTime, players, step]);

  useEffect(() => {
    if (phase === "shake") {
      play("shake");
      const loop = setInterval(() => play("shake"), 1100);
      return () => clearInterval(loop);
    }
    if (phase === "done") play("tada");
  }, [phase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (shaken && confirmed) setPhase("done");
  }, [shaken, confirmed]);

  return (
    <motion.div
      className={bare ? "flex w-full flex-col items-center" : "paper fixed inset-0 z-[65] flex h-dvh flex-col items-center justify-center overflow-hidden py-6"}
      initial={bare ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      role={bare ? undefined : "dialog"}
      aria-modal={bare ? undefined : true}
      aria-live="polite"
    >
      <Confetti active={phase === "done"} count={90} />

      {/* dvh, not vh: on phones vh counts the space under the browser bars, which pushed the ending off-screen. */}
      <div className="relative h-[min(50dvh,28rem)] w-full max-w-lg shrink">
        {players.map((p, i) => {
          const angle = (i / players.length) * Math.PI - Math.PI;
          const sx = Math.cos(angle) * 160;
          const sy = Math.sin(angle) * 180 - 40;
          return (
            <motion.div
              key={p.id}
              className="absolute top-[62%] left-1/2 flex -translate-x-1/2 flex-col items-center"
              initial={{ x: sx, y: sy, opacity: 0, scale: 1 }}
              animate={{ x: [sx, sx, 0], y: [sy, sy, 10], opacity: [0, 1, 0], scale: [1, 1, 0.3] }}
              transition={{ duration: 1.1, delay: i * step, times: [0, 0.35, 1], ease: "easeIn" }}
            >
              <Avatar id={p.avatar} size={56} alive={false} />
              <span className="mt-1 rounded-md border-2 border-edge bg-white px-1.5 text-xs font-bold">{p.name}</span>
            </motion.div>
          );
        })}

        {/* top hat */}
        <motion.svg
          viewBox="0 0 200 170"
          className="absolute bottom-0 left-1/2 w-44 -translate-x-1/2 sm:w-56"
          animate={phase === "shake" ? { rotate: [0, -8, 8, -6, 6, 0], y: [0, -6, 0, -4, 0] } : phase === "done" ? { y: [0, -16, 0] } : {}}
          transition={phase === "shake" ? { duration: 1.1, repeat: Infinity } : { duration: 0.5 }}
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

      <div className="mt-4 min-h-36 shrink-0 px-4 text-center">
        {phase !== "done" ? (
          <p className="font-display text-3xl font-semibold">{phase === "fly" ? t("intoHat") : t("shuffling")}</p>
        ) : finale ? (
          finale
        ) : (
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
            <h2 className="font-display text-4xl font-bold sm:text-5xl">{t("done")}</h2>
            <div className="mt-2">
              <Sticker tilt={-4} color="bg-lilac">
                {t("doneSticker")}
              </Sticker>
            </div>
            <button className="btn btn-primary mt-5" onClick={onDone} autoFocus>
              {t("back")}
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
