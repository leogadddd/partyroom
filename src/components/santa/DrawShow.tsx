"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Gift } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { DrawAnimation } from "@/components/DrawAnimation";
import { GiftBox } from "@/components/GiftBox";
import { Confetti, Doodle, Sticker } from "@/components/ui";
import { play } from "@/lib/client/sound";
import type { PublicPlayer } from "@/lib/types";

type Stage = "hat" | "gift" | "opening" | "match";

/**
 * Full-screen draw on a player's phone: names into the hat, then their own
 * gift to tap open, then who they're buying for. `onClose` fires once they've
 * seen their match (the page then shows it, plus wishlists).
 */
export function DrawShow({
  players,
  match,
  skipHat = false,
  onHatDone,
  onRevealed,
  onClose,
}: {
  players: PublicPlayer[];
  match: PublicPlayer | null;
  skipHat?: boolean;
  /** The hat finished: later visits can go straight to the gift. */
  onHatDone?: () => void;
  /** Their match is on screen: later visits skip the whole show. */
  onRevealed?: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("show");
  const [stage, setStage] = useState<Stage>(skipHat ? "gift" : "hat");
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    if (stage !== "opening") return;
    play("unwrap");
    const t1 = setTimeout(() => {
      setStage("match");
      play("reveal");
      onRevealed?.();
    }, 1100);
    return () => clearTimeout(t1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // A couple of wiggles first: the anticipation is the fun part.
  function tapGift() {
    if (taps < 2) {
      play("wiggle");
      setTaps(taps + 1);
    } else setStage("opening");
  }

  // One stage for the whole show: the backdrop never changes, only what's on it,
  // so the hat sinking and the gift rising read as one scene.
  return (
    <motion.div
      className="paper fixed inset-0 z-[66] flex h-dvh flex-col items-center justify-center overflow-hidden px-6 py-6 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      role="dialog"
      aria-modal
      aria-live="polite"
    >
      <Confetti active={stage === "match"} count={120} />
      <Doodle kind="sparkle" color="#ffd43b" className="absolute top-[12%] left-[12%] size-10" />
      <Doodle kind="star" color="#4169f0" className="absolute top-[18%] right-[14%] size-9" />
      <Doodle kind="burst" color="#ff962e" className="absolute bottom-[16%] left-[16%] size-11" />

      <AnimatePresence mode="wait">
        {stage === "hat" ? (
          <motion.div key="hat" className="flex w-full flex-col items-center" exit={{ y: "40vh", opacity: 0, transition: { duration: 0.35, ease: "easeIn" } }}>
            <DrawAnimation
              bare
              players={players}
              finale={
                <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
                  <h2 className="font-display text-4xl font-bold sm:text-5xl">{t("drawn")}</h2>
                  <button
                    className="btn btn-primary mt-4 h-16 px-8 text-xl"
                    onClick={() => {
                      onHatDone?.();
                      setStage("gift");
                    }}
                    autoFocus
                  >
                    <Gift className="size-6" strokeWidth={2.5} /> {t("yourGift")}
                  </button>
                </motion.div>
              }
            />
          </motion.div>
        ) : stage !== "match" ? (
          <motion.div
            key="gift"
            initial={{ y: "30vh", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 18 }}
            exit={{ opacity: 0, scale: 1.2, transition: { duration: 0.2 } }}
            className="flex flex-col items-center"
          >
            <Sticker tilt={-6} className="mb-4 text-xl sm:mb-6">
              {t("forYou")}
            </Sticker>
            <motion.button
              type="button"
              onClick={stage === "gift" ? tapGift : undefined}
              aria-label={t("tapAria")}
              initial={{ scale: 0, rotate: -20 }}
              animate={
                stage === "opening"
                  ? { scale: 1.1, rotate: 0, y: 0 }
                  : taps === 0
                    ? { scale: 1, rotate: [0, -4, 4, 0], y: [0, -10, 0] }
                    : { scale: 1 + taps * 0.06, rotate: [0, -14, 14, -10, 10, 0] }
              }
              transition={
                stage === "opening"
                  ? { duration: 0.2 }
                  : taps === 0
                    ? { scale: { type: "spring", stiffness: 260, damping: 12 }, default: { repeat: Infinity, duration: 1.6 } }
                    : { duration: 0.45 }
              }
              key={`g${taps}`}
              className="rounded-full focus-visible:ring-4 focus-visible:ring-sun"
            >
              <GiftBox size={190} open={stage === "opening"} />
            </motion.button>
            <p className="mt-4 font-display text-3xl font-bold sm:mt-6">{stage === "opening" ? t("opening") : taps === 0 ? t("tap") : t("tapMore")}</p>
          </motion.div>
        ) : (
          <motion.div
            key="match"
            initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 14 }}
            className="flex w-full max-w-md flex-col items-center"
          >
            {match ? (
              <>
                <p className="font-hand text-3xl">{t("for")}</p>
                <div className="relative mt-4">
                  <Avatar id={match.avatar} size={150} bob />
                  <Doodle kind="star" color="#ffd43b" className="absolute -top-5 -right-7 size-14 rotate-12" />
                </div>
                <div className="relative mt-4 max-w-full">
                  <p className="font-display text-5xl font-bold break-words sm:text-6xl">{match.name}</p>
                  <Doodle kind="underline" color="#ff962e" className="absolute -bottom-2 left-0 h-3 w-full" />
                </div>
                <p className="mt-5 font-semibold text-ink-soft">{t("secretNote")}</p>
              </>
            ) : (
              <p className="font-display text-3xl font-semibold">{t("noMatch")}</p>
            )}
            <button className="btn btn-primary mt-6 h-16 px-8 text-xl" onClick={onClose} autoFocus>
              {t("continue")} <ArrowRight className="size-6" strokeWidth={2.75} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
