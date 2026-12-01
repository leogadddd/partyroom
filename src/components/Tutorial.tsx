"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CircleHelp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Sheet } from "@/components/ui";
import type { GameId } from "@/lib/games";
import { GUIDES, shotSrc } from "@/lib/guides";

/**
 * Step-by-step tutorial: a real screenshot per step with a short caption.
 * Swipe, tap the dots, or use Back / Next. Used on game pages and behind the
 * "?" button inside each game.
 */
export function Tutorial({ game, onDone }: { game: GameId; onDone?: () => void }) {
  const t = useTranslations("guide");
  const tp = useTranslations("gamePage");
  const { steps } = GUIDES[game];
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const go = (n: number) => {
    if (n < 0 || n >= steps) return;
    setDir(n > i ? 1 : -1);
    setI(n);
  };
  const last = i === steps - 1;

  return (
    <div className="flex flex-col items-center">
      {/* Capped to about half the screen, so picture, caption and buttons fit without scrolling. */}
      <div className="relative w-full overflow-hidden" style={{ height: "min(50dvh, 520px)" }}>
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.figure
            key={i}
            custom={dir}
            initial={{ x: `${dir * 60}%`, opacity: 0, rotate: dir * 4 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            exit={{ x: `${dir * -60}%`, opacity: 0, rotate: dir * -4 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50) go(i + 1);
              else if (info.offset.x > 50) go(i - 1);
            }}
            className="absolute inset-0 flex cursor-grab justify-center active:cursor-grabbing"
          >
            {/* A phone-shaped frame around the real screenshot. */}
            <div className="relative h-full overflow-hidden rounded-[28px] border-[4px] border-edge bg-ink p-1.5 shadow-pop">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shotSrc(game, i + 1)} alt={t(`${game}.steps.${i + 1}.t`)} draggable={false} className="h-full w-auto rounded-[20px] object-cover object-top select-none" />
              <span className="absolute top-3 left-3 flex size-9 items-center justify-center rounded-full border-[3px] border-edge bg-orange font-display text-lg font-bold text-white">{i + 1}</span>
            </div>
          </motion.figure>
        </AnimatePresence>
      </div>

      <div className="mt-4 min-h-24 text-center" aria-live="polite">
        <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">{tp("stepOf", { n: i + 1, total: steps })}</p>
        <p className="font-display text-2xl font-bold">{t(`${game}.steps.${i + 1}.t`)}</p>
        <p className="mx-auto max-w-sm font-semibold text-ink-soft">{t(`${game}.steps.${i + 1}.b`)}</p>
      </div>

      <div className="mt-3 flex items-center gap-1.5" role="tablist">
        {Array.from({ length: steps }, (_, n) => (
          <button
            key={n}
            type="button"
            role="tab"
            aria-selected={n === i}
            aria-label={tp("stepOf", { n: n + 1, total: steps })}
            onClick={() => go(n)}
            className={`h-2.5 rounded-full border-2 border-edge transition-all ${n === i ? "w-7 bg-orange" : "w-2.5 bg-white"}`}
          />
        ))}
      </div>

      <div className="mt-4 grid w-full grid-cols-2 gap-3">
        <button type="button" className="btn" disabled={i === 0} onClick={() => go(i - 1)}>
          <ArrowLeft className="size-5" strokeWidth={2.75} /> {tp("prev")}
        </button>
        {last && onDone ? (
          <button type="button" className="btn btn-primary" onClick={onDone}>
            <Check className="size-5" strokeWidth={3} /> {tp("done")}
          </button>
        ) : (
          <button type="button" className="btn btn-primary" disabled={last} onClick={() => go(i + 1)}>
            {tp("next")} <ArrowRight className="size-5" strokeWidth={2.75} />
          </button>
        )}
      </div>
    </div>
  );
}

/** The "?" inside a game: opens the tutorial in a sheet. */
export function TutorialButton({ game, className = "" }: { game: GameId; className?: string }) {
  const tp = useTranslations("gamePage");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`icon-btn size-10 sm:size-12 ${className}`} onClick={() => setOpen(true)} aria-label={tp("help")} title={tp("help")}>
        <CircleHelp className="size-5" strokeWidth={2.5} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={tp("help")}>
        {open && <Tutorial game={game} onDone={() => setOpen(false)} />}
      </Sheet>
    </>
  );
}
